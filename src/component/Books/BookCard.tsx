import { Box, Button, Card, CardActionArea, CardActions, CardContent, CardMedia, Chip, Typography } from '@mui/material';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Book } from '../../store/bookstore';

interface BookCardProps {
  book: Book;
}

const BookCard = ({ book }: BookCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const navigate = useNavigate();
  const amazonSearchUrl = `https://www.amazon.it/s?k=${encodeURIComponent(`${book.title} ${book.author}`)}`;

  const handleCardClick = () => {
    navigate(`/book/${book.id}`);
  };

  return (
    <Card sx={{ display: 'flex', width: '100%', alignItems: 'flex-start' }}>
      <Box sx={{ display: 'flex', width: '100%', alignItems: 'flex-start' }}>
        <CardMedia
          component="img"
          sx={{ width: 130, flexShrink: 0, objectFit: 'cover' }}
          image={book.coverUrl}
          alt={`Copertina di ${book.title}`}
          loading="lazy"
        />
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexGrow: 1 }}>
          <CardContent sx={{ flex: '1 1 auto' }}>
            <Typography component="div" variant="h5" fontWeight="bold">
              {book.title}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary" component="div" sx={{ mb: 1 }}>
              di {book.author}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
              {book.genre.split(/\s*,\s*/).map(g => <Chip key={g} label={g} color="primary" variant="outlined" size="small" />)}
            </Box>
            <CardActionArea onClick={handleCardClick} sx={{ p: 0, m: 0, display: 'block' }}>
              <Box sx={{ minHeight: 40 }}>
                {book.plot && book.plot.trim() && book.plot.trim() !== 'N/A' && book.plot.trim().length > 1 ? (
                  <>
                    <Typography variant="body2" color="text.secondary" sx={{
                      display: '-webkit-box',
                      WebkitBoxOrient: 'vertical',
                      WebkitLineClamp: isExpanded ? 'none' : 1,
                      maxHeight: isExpanded ? '200px' : '1.2em', // Controlla l'altezza
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      transition: 'max-height 0.3s ease-in-out', // Aggiunge l'animazione
                    }}>
                      {book.plot}
                    </Typography>
                    <Button size="small" sx={{ p: 0, mt: 0.5, alignSelf: 'flex-start' }} onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }}>
                      {isExpanded ? 'Mostra meno' : 'Leggi di più'}
                    </Button>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>Nessuna trama disponibile</Typography>
                )}
              </Box>
            </CardActionArea>
          </CardContent>
          <CardActions sx={{ alignSelf: 'flex-end', p: 2 }}>
            <Button size="small" href={amazonSearchUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
              Acquista su Amazon
            </Button>
          </CardActions>
        </Box>
      </Box>
    </Card>
  );
};

export default React.memo(BookCard);
