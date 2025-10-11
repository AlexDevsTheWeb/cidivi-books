import { create } from 'zustand';
import { model } from '../firebase';

const genreTranslations: Record<string, string> = {
  'Fiction': 'Romanzo',
  'Juvenile Fiction': 'Narrativa per ragazzi',
  'Science Fiction': 'Fantascienza',
  'Fantasy': 'Fantasy',
  'Mystery': 'Mistero',
  'Thrillers': 'Thriller',
  'Suspense': 'Suspense',
  'Horror': 'Horror',
  'Romance': 'Romanzo Rosa',
  'History': 'Storico',
};

const genericGenres = ['Fiction', 'Romanzo', 'Books', 'Literary Collections'];

// Funzione per mescolare un array (algoritmo di Fisher-Yates)
function shuffleArray<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  genre: string;
  plot: string;
  reason?: string;
}

interface BookState {
  recommendations: Book[] | null;
  loading: boolean;
  error: string | null;
  authorRecommendations: Book[] | null;
  authorRecommendationsLoading: boolean;
  selectedBook: Book | null;
  searchedBookMetadata: Book | null;
  recentSearches: string[];
  fetchRecommendations: (title: string) => Promise<void>;
  fetchBookById: (id: string) => Promise<void>;
  fetchAuthorRecommendations: (authorName: string, currentBookId: string) => Promise<void>;
  addRecentSearch: (title: string) => void;
  loadRecentSearches: () => void;
}

export const useBookStore = create<BookState>((set) => ({
  recommendations: null,
  loading: false,
  error: null,
  authorRecommendations: null,
  authorRecommendationsLoading: false,
  selectedBook: null,
  searchedBookMetadata: null,
  recentSearches: [],
  fetchRecommendations: async (title) => {
    if (!title) return;
    set(state => {
      state.addRecentSearch(title);
      return {};
    });

    set({ loading: true, error: null, recommendations: null, searchedBookMetadata: null });
    try {
      // Step 1: Trova il libro inserito dall'utente per ottenere i metadati
      const initialResponse = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(title)}&maxResults=1&langRestrict=it`);
      if (!initialResponse.ok) throw new Error('Errore nella ricerca del libro iniziale.');
      const initialData = await initialResponse.json();

      if (initialData.totalItems === 0) {
        throw new Error('Libro non trovato. Prova con un altro titolo.');
      }

      const initialVolumeInfo = initialData.items[0].volumeInfo;

      // Step 1.5: Arricchisci i dati con Open Library API usando l'ISBN
      const isbn = initialVolumeInfo.industryIdentifiers?.find(
        (id: { type: string }) => id.type === 'ISBN_13' || id.type === 'ISBN_10'
      )?.identifier;

      let openLibrarySubjects: string[] = [];
      if (isbn) {
        try {
          const openLibraryResponse = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&jscmd=data&format=json`);
          if (openLibraryResponse.ok) {
            const openLibraryData = await openLibraryResponse.json();
            const bookData = openLibraryData[`ISBN:${isbn}`];
            if (bookData && bookData.subjects) {
              openLibrarySubjects = bookData.subjects.map((s: { name: string }) => s.name).slice(0, 5);
            }
          }
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (e) {
          console.warn("Chiamata a Open Library fallita, procedo con i dati di Google.");
        }
      }

      const categories = openLibrarySubjects.length > 0 ? openLibrarySubjects : initialVolumeInfo.categories;

      if (!categories || categories.length === 0) {
        throw new Error('Genere non trovato per questo libro. Impossibile trovare suggerimenti simili.');
      }

      const translatedCategories = categories.map((c: string) => genreTranslations[c] || c);

      const finalCategoriesForMetadata = openLibrarySubjects.length > 0 ? openLibrarySubjects : translatedCategories;

      set({
        searchedBookMetadata: {
          id: initialData.items[0].id,
          title: initialVolumeInfo.title,
          author: initialVolumeInfo.authors?.join(', ') || 'Sconosciuto',
          genre: finalCategoriesForMetadata.join(', '),
          coverUrl: '', // Non necessaria qui
          plot: '', // Non necessaria qui
        }
      });

      // Step 2: Scegli il genere più specifico per la ricerca
      const specificCategories = categories.filter((cat: string) => !genericGenres.includes(cat));
      const categoryToSearch = specificCategories.length > 0 ? specificCategories[0] : categories[0];

      // Step 3: Usa Gemini per ottenere suggerimenti intelligenti
      const prompt = `
        Sei un esperto libraio. Ho appena letto "${initialVolumeInfo.title}" di ${initialVolumeInfo.authors?.join(', ')}.
        I suoi generi principali sono: ${finalCategoriesForMetadata.join(', ')}.

        Suggeriscimi 6 libri simili disponibili in lingua italiana.
        Per ogni libro, forniscimi una breve motivazione (massimo 20 parole) del perché me lo consigli.

        Rispondi ESCLUSIVAMENTE con un array JSON con questo formato:
        [
          {"title": "Titolo Libro 1", "author": "Autore 1", "reason": "Motivazione 1..."},
          {"title": "Titolo Libro 2", "author": "Autore 2", "reason": "Motivazione 2..."}
        ]
      `;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();

      const jsonString = responseText.replace(/```json|```/g, '').trim();
      const aiRecommendations = JSON.parse(jsonString) as { title: string; author: string; reason: string }[];

      // Step 4: Arricchisci i dati con Google Books API
      const enrichedRecommendations = await Promise.all(
        aiRecommendations.map(async (rec) => {
          const bookResponse = await fetch(`https://www.googleapis.com/books/v1/volumes?q=intitle:"${encodeURIComponent(rec.title)}"+inauthor:"${encodeURIComponent(rec.author)}"&langRestrict=it&maxResults=1`);
          const bookData = await bookResponse.json();

          if (bookData.totalItems > 0) {
            const item = bookData.items[0];
            const volumeInfo = item.volumeInfo;
            const book: Book = {
              id: item.id,
              title: volumeInfo.title,
              author: volumeInfo.authors?.join(', ') || rec.author,
              coverUrl: volumeInfo.imageLinks?.thumbnail || `https://via.placeholder.com/151x220.png?text=No+Cover`,
              genre: volumeInfo.categories?.map((c: string) => genreTranslations[c] || c).join(', ') || 'N/D',
              plot: volumeInfo.description || 'Nessuna trama disponibile.',
              reason: rec.reason,
            };
            return book;
          }
          return null;
        })
      );

      const finalRecommendations = enrichedRecommendations.filter((b): b is Book => b !== null);

      if (finalRecommendations.length === 0) {
        throw new Error("L'IA non è riuscita a trovare suggerimenti validi. Riprova.");
      }

      set({ recommendations: finalRecommendations, loading: false });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },
  fetchBookById: async (id: string) => {
    set({ loading: true, error: null, selectedBook: null });
    try {
      const response = await fetch(`https://www.googleapis.com/books/v1/volumes/${id}`);
      if (!response.ok) throw new Error('Errore nel recupero dei dettagli del libro.');
      const item = await response.json();

      const volumeInfo = item.volumeInfo;
      const book: Book = {
        id: item.id,
        title: volumeInfo.title,
        author: volumeInfo.authors?.join(', ') || 'Sconosciuto',
        coverUrl: volumeInfo.imageLinks?.thumbnail || `https://via.placeholder.com/151x220.png?text=No+Cover`,
        genre: volumeInfo.categories?.map((c: string) => genreTranslations[c] || c).join(', ') || 'N/D',
        plot: volumeInfo.description || 'Nessuna trama disponibile.',
      };

      set({ selectedBook: book, loading: false });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },
  fetchAuthorRecommendations: async (authorName, currentBookId) => {
    if (!authorName) return;
    set({ authorRecommendationsLoading: true, authorRecommendations: null });
    try {
      const query = `inauthor:"${encodeURIComponent(authorName)}"`;
      const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=10&langRestrict=it`);
      if (!response.ok) throw new Error('Errore nel recupero dei libri dello stesso autore.');

      const data = await response.json();
      if (data.totalItems === 0) {
        set({ authorRecommendations: [], authorRecommendationsLoading: false });
        return;
      }

      const recommendations = data.items
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((item: any): Book | null => {
          const volumeInfo = item.volumeInfo;
          if (!volumeInfo.authors || !volumeInfo.title || !volumeInfo.imageLinks?.thumbnail) return null;
          return {
            id: item.id,
            title: volumeInfo.title,
            author: volumeInfo.authors.join(', '),
            coverUrl: volumeInfo.imageLinks.thumbnail,
            genre: volumeInfo.categories?.map((c: string) => genreTranslations[c] || c).join(', ') || 'N/D',
            plot: volumeInfo.description || 'Nessuna trama disponibile.',
          };
        })
        .filter((book: Book | null): book is Book => book !== null && book.id !== currentBookId)
        .slice(0, 5);

      set({ authorRecommendations: recommendations, authorRecommendationsLoading: false });
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      set({ authorRecommendations: [], authorRecommendationsLoading: false });
    }
  },
  addRecentSearch: (title) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    set(state => {
      const lowercasedTitle = trimmedTitle.toLowerCase();
      const filteredSearches = state.recentSearches.filter(s => s.toLowerCase() !== lowercasedTitle);
      const newSearches = [trimmedTitle, ...filteredSearches].slice(0, 5);

      localStorage.setItem('recentSearches', JSON.stringify(newSearches));
      return { recentSearches: newSearches };
    });
  },
  loadRecentSearches: () => {
    const storedSearches = localStorage.getItem('recentSearches');
    if (storedSearches) {
      set({ recentSearches: JSON.parse(storedSearches) });
    }
  },
}));
