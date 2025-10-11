import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, Card, CardActionArea, CardMedia, Chip, CircularProgress, Container, Divider, IconButton, Paper, Skeleton, Typography } from '@mui/material';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useBookStore } from '../store/bookstore';

const DetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedBook, loading, error, fetchBookById, authorRecommendations, fetchAuthorRecommendations, authorRecommendationsLoading } = useBookStore();

  useEffect(() => {
    if (id) {
      fetchBookById(id);
    }
  }, [id, fetchBookById]);

  useEffect(() => {
    // Quando il libro principale è caricato, cerca altri libri dello stesso autore.
    if (selectedBook && id) {
      // L'autore potrebbe avere più nomi, prendiamo il primo per la ricerca.
      const mainAuthor = selectedBook.author.split(',')[0];
      fetchAuthorRecommendations(mainAuthor, id);
    }
  }, [selectedBook, id, fetchAuthorRecommendations]);

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><CircularProgress /></Box>;
  }

  if (error) {
    return <Typography color="error" align="center" sx={{ mt: 4 }}>Errore: {error}</Typography>;
  }

  if (!selectedBook) {
    return <Typography align="center" sx={{ mt: 4 }}>Nessun libro selezionato.</Typography>;
  }

  const amazonSearchUrl = `https://www.amazon.it/s?k=${encodeURIComponent(`${selectedBook.title} ${selectedBook.author}`)}`;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <IconButton onClick={() => navigate(-1)} sx={{ mb: 2 }}>
        <ArrowBackIcon />
      </IconButton>
      <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4 }}>
          <CardMedia
            component="img"
            sx={{ width: { xs: '100%', sm: 200 }, height: 'auto', objectFit: 'contain', flexShrink: 0, borderRadius: 1 }}
            image={selectedBook.coverUrl}
            alt={`Copertina di ${selectedBook.title}`}
          />
          <Box>
            <Typography variant="h3" component="h1" fontWeight="bold" gutterBottom>
              {selectedBook.title}
            </Typography>
            <Typography variant="h5" component="h2" color="text.secondary" sx={{ mb: 2 }}>
              di {selectedBook.author}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
              {selectedBook.genre.split(', ').map(g => (
                <Chip key={g} label={g} color="primary" variant="outlined" />
              ))}
            </Box>
            <Typography variant="body1" paragraph sx={{ textAlign: 'justify' }}>
              {selectedBook.plot}
            </Typography>
            <Button
              variant="contained"
              href={amazonSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ mt: 2 }}
            >
              Acquista su Amazon
            </Button>
          </Box>
        </Box>

        {authorRecommendations && authorRecommendations.length > 0 && (
          <>
            <Divider sx={{ my: 4 }} />
            <Typography variant="h5" component="h3" fontWeight="bold" gutterBottom>
              Altro dall'autore
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 2 }}>
              {authorRecommendationsLoading
                ? Array.from(new Array(4)).map((_, index) => (
                  <Skeleton key={index} variant="rectangular" width={120} height={180} sx={{ borderRadius: 1 }} />
                ))
                : authorRecommendations.map(book => (
                  <Card key={book.id} sx={{ flexShrink: 0 }}>
                    <CardActionArea component={Link} to={`/book/${book.id}`}>
                      <CardMedia
                        component="img"
                        sx={{ width: 120, height: 180, objectFit: 'cover' }}
                        image={book.coverUrl}
                        alt={`Copertina di ${book.title}`}
                      />
                    </CardActionArea>
                  </Card>
                ))
              }
            </Box>
          </>
        )}

      </Paper>
    </Container>
  );
};

export default DetailPage;