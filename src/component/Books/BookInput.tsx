import { Autocomplete, Box, Button, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useBookStore } from '../../store/bookstore';

const BookInput = () => {
  const [title, setTitle] = useState('');
  const { fetchRecommendations, loading, recentSearches, loadRecentSearches } = useBookStore();

  useEffect(() => {
    loadRecentSearches();
  }, [loadRecentSearches]);

  const handleSearch = () => {
    if (title.trim()) {
      fetchRecommendations(title.trim());
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <Box sx={{ display: 'flex', gap: 2, width: '100%', maxWidth: '600px', padding: '0 20px' }}>
      <Autocomplete
        fullWidth
        freeSolo
        options={recentSearches}
        value={title}
        onInputChange={(_, newValue) => {
          setTitle(newValue);
        }}
        onChange={(_, newValue) => {
          if (newValue) {
            setTitle(newValue);
            fetchRecommendations(newValue);
          }
        }}
        renderInput={(params) => (
          <TextField {...params} label="Inserisci titolo e/o autore" onKeyPress={handleKeyPress} />
        )}
      />
      <Button variant="contained" color="primary" onClick={handleSearch} disabled={loading || !title.trim()} sx={{ py: '15px', px: 3 }}>
        {loading ? 'Ricerca...' : 'Cerca'}
      </Button>
    </Box>
  );
};

export default BookInput;