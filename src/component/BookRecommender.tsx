// src/components/BookRecommender.tsx

import { Box, Button, CircularProgress, Grid, TextField, Typography } from '@mui/material';
import React, { useState } from 'react';
// Assicurati che i percorsi di importazione siano corretti per il tuo progetto
import BookCard from './Books/BookCard';
import BookCardSkeleton from './Books/BookCardSkeleton';

// Definiamo un tipo per i libri ricevuti dall'API per maggiore sicurezza
interface RecommendedBook {
  id: string;
  title: string;
  author: string;
  plot: string;
  genre: string;
  coverUrl: string;
}

const BookRecommender = () => {
  const [query, setQuery] = useState('');
  const [recommendations, setRecommendations] = useState<RecommendedBook[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault(); // Previene il ricaricamento della pagina se usato in un form
    if (!query) return;

    setIsLoading(true);
    setError('');
    setRecommendations([]);

    try {
      // Qui avviene la chiamata al tuo backend!
      const response = await fetch('http://localhost:3001/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: query }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Si è verificato un errore durante la ricerca.');
      }

      const data: RecommendedBook[] = await response.json();
      setRecommendations(data);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 900, margin: 'auto' }}>
      <Typography variant="h4" component="h1" gutterBottom align="center">
        Trova il tuo prossimo libro
      </Typography>
      <Typography variant="body1" color="text.secondary" align="center" sx={{ mb: 4 }}>
        Inserisci il titolo di un libro che ti è piaciuto e ti consiglieremo 5 titoli simili.
      </Typography>

      <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 1, mb: 4 }}>
        <TextField
          label="Es: 'Il signore degli anelli'"
          variant="outlined"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          fullWidth
          disabled={isLoading}
        />
        <Button type="submit" variant="contained" size="large" disabled={isLoading} sx={{ minWidth: 120 }}>
          {isLoading ? <CircularProgress size={24} color="inherit" /> : 'Consigliami'}
        </Button>
      </Box>

      {error && <Typography color="error" align="center" sx={{ mb: 2 }}>{error}</Typography>}

      <Grid container spacing={2}>
        {isLoading && (
          [...Array(3)].map((_, i) => (
            <Grid size={{ xs: 12 }} key={i}>
              <BookCardSkeleton />
            </Grid>
          ))
        )}

        {recommendations.map((book) => (
          <Grid size={{ xs: 12 }} key={book.id}>
            <BookCard book={book} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default BookRecommender;
