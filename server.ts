// server.ts
import axios from 'axios';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import Groq from 'groq-sdk';

// Carica le variabili d'ambiente dal file .env
dotenv.config();

const app = express();
const port = 3001; // Usiamo una porta diversa da quella del frontend

// Abilita CORS e il parsing di JSON per le richieste in ingresso
app.use(cors());
app.use(express.json());

// --- INTERFACCE E TIPI ---

interface BookMetadata {
  title: string;
  author: string;
  description: string;
  categories: string[];
  imageLinks?: {
    thumbnail?: string;
  };
  industryIdentifiers?: {
    type: string;
    identifier: string;
  };
}

// --- FUNZIONE PER GOOGLE BOOKS API ---

async function getBookMetadata(title: string): Promise<BookMetadata | null> {
  try {
    const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
    if (!apiKey) {
      console.error("Manca la chiave API di Google Books (GOOGLE_BOOKS_API_KEY)");
      return null;
    }
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(title)}&key=${apiKey}`;

    const response = await axios.get(url);
    const bookData = response.data.items?.[0]?.volumeInfo;

    if (!bookData) {
      console.log('Nessun libro trovato per il titolo:', title);
      return null;
    }

    return {
      title: bookData.title,
      author: bookData.authors?.[0] || 'Sconosciuto',
      description: bookData.description || 'Nessuna descrizione.',
      categories: bookData.categories || [], // Manteniamo i generi di Google come fallback
      imageLinks: bookData.imageLinks,
      industryIdentifiers: bookData.industryIdentifiers,
    };
  } catch (error) {
    console.error("Errore nel recuperare i metadati del libro:", error);
    return null;
  }
}

async function getGenresFromOpenLibrary(isbn: string): Promise<string[]> {
  if (!isbn) return [];
  try {
    const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&jscmd=data&format=json`;
    const response = await axios.get(url);
    const bookData = response.data[`ISBN:${isbn}`];

    if (bookData && bookData.subjects) {
      // Prendiamo i primi 5 generi più rilevanti
      const genres = bookData.subjects.map((s: { name: string }) => s.name).slice(0, 5);
      console.log(`Generi trovati su Open Library per ISBN ${isbn}:`, genres);
      return genres;
    }
    return [];
     
  } catch (error) {
    console.error("Errore nel recuperare i metadati del libro:", error);
    return null;
  }
}

// --- FUNZIONE PER GROQ/LLAMA API ---

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getBookRecommendations(book: BookMetadata): Promise<any[]> {
  const systemPrompt = `
    Sei un esperto bibliotecario. La tua risposta DEVE essere unicamente un array JSON valido di oggetti, 
    strutturato così: { "recommendations": [{ "title": "Titolo Libro", "author": "Autore Libro" }] }.
    Non aggiungere testo o commenti fuori dal JSON.
  `;

  const userPrompt = `
    Mi è piaciuto il libro "${book.title}" di ${book.author}.
    Trama: "${book.description}".
    Generi: ${book.categories.join(', ')}.
    Consigliami 5 libri simili, fornendo solo titolo e autore nel formato JSON richiesto.
  `;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      model: "llama-3.1-8b-instant",
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const responseContent = chatCompletion.choices[0]?.message?.content;
    if (!responseContent) return [];

    const parsedJson = JSON.parse(responseContent);
    const recommendations = Object.values(parsedJson).find(value => Array.isArray(value));
    
    return recommendations || [];

  } catch (error) {
    console.error("Errore nell'ottenere le raccomandazioni da Groq:", error);
    return [];
  }
}

// --- ENDPOINT API ---

app.post('/api/recommendations', async (req, res) => {
  const { title } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Il titolo è obbligatorio' });
  }

  // 1. Ottieni i metadati del libro di partenza
  const sourceBookMetadata = await getBookMetadata(title);
  if (!sourceBookMetadata) {
    return res.status(404).json({ error: `Libro "${title}" non trovato.` });
  }

  // 1.5. Arricchisci i generi con Open Library
  const isbn = sourceBookMetadata.industryIdentifiers?.find(
    id => id.type === 'ISBN_13' || id.type === 'ISBN_10'
  )?.identifier;

  let finalCategories = sourceBookMetadata.categories;
  if (isbn) {
    const openLibraryGenres = await getGenresFromOpenLibrary(isbn);
    if (openLibraryGenres.length > 0) {
      finalCategories = openLibraryGenres; // Sovrascriviamo i generi con quelli (spesso migliori) di Open Library
    }
  }

  // 2. Ottieni le raccomandazioni dall'LLM
  const recommendations = await getBookRecommendations({ ...sourceBookMetadata, categories: finalCategories });
  if (recommendations.length === 0) {
    return res.status(500).json({ error: 'Impossibile generare raccomandazioni.' });
  }

  // 3. Arricchisci le raccomandazioni con metadati (copertina, etc.)
  const enrichedRecommendations = await Promise.all(
    recommendations.map(async (rec) => {
      const metadata = await getBookMetadata(`${rec.title} ${rec.author}`);
      return {
        id: Math.random().toString(36).substring(7),
        title: rec.title,
        author: rec.author,
        plot: metadata?.description || 'Trama non disponibile.',
        genre: metadata?.categories?.join(', ') || 'Sconosciuto',
        coverUrl: metadata?.imageLinks?.thumbnail || 'https://via.placeholder.com/100x154.png?text=No+Cover'
      };
    })
  );

  res.json(enrichedRecommendations);
});

// --- AVVIO DEL SERVER ---

app.listen(port, () => {
  console.log(`🚀 Server in ascolto su http://localhost:${port}`);
});
