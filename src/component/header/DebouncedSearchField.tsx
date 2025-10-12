import { TextField } from '@mui/material';
import React, { useEffect, useState } from 'react';

interface DebouncedSearchFieldProps {
  onSearch: (query: string) => void;
  delay?: number;
}

const DebouncedSearchField: React.FC<DebouncedSearchFieldProps> = ({ onSearch, delay = 500 }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handler = setTimeout(() => {
      if (query) {
        onSearch(query);
      }
    }, delay);

    // Pulisce il timer a ogni nuova digitazione
    return () => {
      clearTimeout(handler);
    };
  }, [query, delay, onSearch]);

  return (
    <TextField fullWidth label="Cerca un libro..." variant="outlined" value={query} onChange={(e) => setQuery(e.target.value)} />
  );
};

export default DebouncedSearchField;