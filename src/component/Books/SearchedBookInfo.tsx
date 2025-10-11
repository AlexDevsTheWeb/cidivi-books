import { Box, Chip, Paper, Typography } from '@mui/material';
import { useBookStore } from '../../store/bookstore';

const SearchedBookInfo = () => {
  const { searchedBookMetadata, loading } = useBookStore();

  if (loading || !searchedBookMetadata) {
    return null;
  }

  return (
    <Paper elevation={2} sx={{ p: 2, mt: -2, mb: 2, maxWidth: '600px', width: '100%', bgcolor: 'action.hover' }}>
      <Typography variant="body2" sx={{ mb: 1 }}>
        Libro di riferimento: <strong>{searchedBookMetadata.title}</strong>
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="caption">
          Generi usati per i suggerimenti (da Open Library):
        </Typography>
        {searchedBookMetadata.genre.split(', ').map(g => (
          <Chip key={g} label={g} size="small" />
        ))}
      </Box>
    </Paper>
  );
};

export default SearchedBookInfo;