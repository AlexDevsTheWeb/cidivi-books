import { Grid, Grow, Typography } from '@mui/material';
import React from 'react';
import { useBookStore, type Book } from '../../store/bookstore';
import BookCard from './BookCard';
import BookCardSkeleton from './BookCardSkeleton';

const BookList: React.FC = () => {
  const { recommendations, loading, error } = useBookStore();

  if (loading) {
    return (
      <Grid container spacing={4} sx={{ p: 2, maxWidth: '1200px', mt: 2 }}>
        {Array.from(new Array(6)).map((_, index) => (
          <Grid size={{ xs: 12, md: 6 }} key={index}>
            <BookCardSkeleton />
          </Grid>
        ))}
      </Grid>
    );
  }

  if (error) {
    return <Typography color="error" align="center" sx={{ mt: 4 }}>Errore: {error}</Typography>;
  }

  if (!recommendations || recommendations.length === 0) {
    return <Typography align="center" sx={{ mt: 4, fontStyle: 'italic' }}>Non ci sono suggerimenti, inizia inserendo un libro</Typography>;
  }

  return (
    <Grid container spacing={4} sx={{ p: 2, maxWidth: '1200px', mt: 2 }}>
      {recommendations.map((book: Book, index) => (
        <Grow in={true} key={book.id} timeout={500 + index * 200}>
          <Grid size={{ xs: 12, md: 6 }}>
            <BookCard book={book} />
          </Grid>
        </Grow>
      ))}
    </Grid>
  );
};

export default BookList;
