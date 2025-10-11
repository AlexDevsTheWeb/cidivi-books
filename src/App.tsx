import { CssBaseline } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { useMemo } from 'react';
import { Route, Routes } from 'react-router-dom';
import DetailPage from './pages/DetailPage';
import Homepage from './pages/Homepage';

function App() {
  const theme = useMemo(
    () => createTheme({ palette: { mode: 'dark' } }),
    [],
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/book/:id" element={<DetailPage />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;