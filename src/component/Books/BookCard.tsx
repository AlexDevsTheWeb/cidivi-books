import { Box, Button, Card, CardActionArea, CardActions, CardContent, CardMedia, Chip, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import type { Book } from '../../store/bookstore';

interface BookCardProps {
  book: Book;
}

const BookCard = ({ book }: BookCardProps) => {
  const navigate = useNavigate();
  const amazonSearchUrl = `https://www.amazon.it/s?k=${encodeURIComponent(`${book.title} ${book.author}`)}`;

  const handleCardClick = () => {
    navigate(`/book/${book.id}`);
  };

  return (
    <Card sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%' }}>
      <CardActionArea onClick={handleCardClick} sx={{ display: 'flex', flexGrow: 1, alignItems: 'flex-start' }}>
        <CardMedia
          component="img"
          sx={{ width: 151, flexShrink: 0, objectFit: 'cover', height: '100%' }}
          image={book.coverUrl}
          alt={`Copertina di ${book.title}`}
        />
        <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          <CardContent sx={{ flex: '1 0 auto' }}>
            <Typography component="div" variant="h5" fontWeight="bold">
              {book.title}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary" component="div" sx={{ mb: 1 }}>
              di {book.author}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
              {book.genre.split(', ').map(g => <Chip key={g} label={g} color="primary" variant="outlined" size="small" />)}
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 3,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {book.plot}
            </Typography>
          </CardContent>
        </Box>
      </CardActionArea>
      <CardActions sx={{ alignSelf: 'flex-end', p: 2 }}>
        <Button size="small" href={amazonSearchUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          Acquista su Amazon
        </Button>
      </CardActions>
    </Card>
  );
};

export default BookCard;
