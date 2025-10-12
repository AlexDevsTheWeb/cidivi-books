import { Box, Button, Grid, Grow, Typography } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useBookStore, type Book } from '../../store/bookstore';
import BookCard from './BookCard';
import MagnifyingGlassLoader from './MagnifyingGlassLoader';

const INITIAL_VISIBLE_BOOKS = 3;

const AnimatedBookItem: React.FC<{ book: Book; index: number }> = ({ book, index }) => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 50 + index * 100);
    return () => clearTimeout(timer);
  }, [index]);

  return <Grow in={show}><Grid size={{ xs: 12 }}><BookCard book={book} /></Grid></Grow>;
};

const BookList: React.FC = () => {
  const { recommendations, loading, error } = useBookStore();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_BOOKS);

  // Resetta il contatore quando i suggerimenti cambiano
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_BOOKS);
  }, [recommendations]);

  if (loading) {
    return <MagnifyingGlassLoader />;
  }

  if (error) {
    return <Typography color="error" align="center" sx={{ mt: 4 }}>Errore: {error}</Typography>;
  }

  if (!recommendations || recommendations.length === 0) {
    return <Typography align="center" sx={{ mt: 4, fontStyle: 'italic' }}>Non ci sono suggerimenti, inizia inserendo un libro</Typography>;
  }

  const showMore = () => {
    setVisibleCount((prevVisibleCount) => prevVisibleCount + 3);
  };

  const hasMore = recommendations.length > visibleCount;
  const remainingCount = recommendations.length - visibleCount;

  return (
    <>
      <Grid container spacing={4} sx={{ p: 2, maxWidth: '800px', margin: 'auto', mt: 2 }} alignItems="stretch">
        {recommendations.slice(0, visibleCount).map((book: Book, index) => (
          <AnimatedBookItem key={book.id} book={book} index={index} />
        ))}
      </Grid>
      {hasMore && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2, mb: 4 }}>
          <Button
            variant="outlined"
            onClick={(e) => {
              (e.currentTarget as HTMLElement).blur();
              showMore();
            }}>Mostra altri ({remainingCount})</Button>
        </Box>
      )}
    </>
  );
};

export default BookList;
