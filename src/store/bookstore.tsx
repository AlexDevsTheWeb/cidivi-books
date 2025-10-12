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

export const useBookStore = create<BookState>((set, get) => ({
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
    get().addRecentSearch(title);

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

      // Step 3: Usa Gemini per ottenere suggerimenti intelligenti
      const prompt = `
        Sei un esperto libraio. Ho appena letto "${initialVolumeInfo.title}" di ${initialVolumeInfo.authors?.join(', ')}.
        I suoi generi principali sono: ${finalCategoriesForMetadata.join(', ')}.

        Suggeriscimi 9 libri simili disponibili in lingua italiana.
        Per ogni libro, forniscimi una breve motivazione (massimo 20 parole) del perché me lo consigli. Rispondi ESCLUSIVAMENTE con un oggetto JSON per riga, senza virgole tra gli oggetti e senza racchiuderli in un array.
        Esempio:
        {"title": "Titolo Libro 1", "author": "Autore 1", "reason": "Motivazione 1..."}
        {"title": "Titolo Libro 2", "author": "Autore 2", "reason": "Motivazione 2..."}
      `;

      // Usa generateContentStream per ricevere i dati in streaming
      const result = await model.generateContentStream(prompt);

      let hasResults = false;
      const enrichedPromises: Promise<void>[] = [];

      // Funzione per processare ogni suggerimento
      const processRecommendation = async (rec: { title: string; author: string; reason: string }) => {
        const enrichedBook = await enrichSingleRecommendation(rec);
        if (enrichedBook) {
          hasResults = true;
          set(state => ({
            recommendations: [...(state.recommendations || []), enrichedBook]
          }));
        }
      };

      let buffer = '';
      for await (const chunk of result.stream) {
        buffer += chunk.text();
        let eolIndex;
        while ((eolIndex = buffer.indexOf('\n')) >= 0) {
          const line = buffer.substring(0, eolIndex).trim();
          buffer = buffer.substring(eolIndex + 1);
          if (line.startsWith('{') && line.endsWith('}')) {
            try {
              const rec = JSON.parse(line);
              enrichedPromises.push(processRecommendation(rec));
            } catch (e) {
              console.warn('Could not parse streaming JSON line:', line, e);
            }
          }
        }
      }
      // Process remaining buffer
      if (buffer.trim().startsWith('{') && buffer.trim().endsWith('}')) {
        try {
          const rec = JSON.parse(buffer.trim());
          enrichedPromises.push(processRecommendation(rec));
        } catch (e) {
          console.warn('Could not parse final streaming JSON line:', buffer, e);
        }
      }

      await Promise.all(enrichedPromises);

      if (!hasResults) {
        throw new Error("L'IA non è riuscita a trovare suggerimenti validi. Riprova.");
      }

      set({ loading: false });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      set({ error: error.message, loading: false, recommendations: null });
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

async function enrichSingleRecommendation(
  rec: { title: string; author: string; reason: string }
): Promise<Book | null> {
  try {
    const bookResponse = await fetch(`https://www.googleapis.com/books/v1/volumes?q=intitle:"${encodeURIComponent(rec.title)}"+inauthor:"${encodeURIComponent(rec.author)}"&langRestrict=it&maxResults=1`);
    if (!bookResponse.ok) return null;
    const bookData = await bookResponse.json();

    if (bookData.totalItems > 0) {
      const item = bookData.items[0];
      const volumeInfo = item.volumeInfo;
      return {
        id: item.id,
        title: volumeInfo.title,
        author: volumeInfo.authors?.join(', ') || rec.author,
        coverUrl: volumeInfo.imageLinks?.thumbnail || `https://via.placeholder.com/151x220.png?text=No+Cover`,
        genre: volumeInfo.categories?.map((c: string) => genreTranslations[c] || c).join(', ') || 'N/D',
        plot: volumeInfo.description || 'Nessuna trama disponibile.',
        reason: rec.reason,
      };
    }
    return null;
  } catch (error) {
    console.error('Error enriching recommendation:', error);
    return null;
  }
}
