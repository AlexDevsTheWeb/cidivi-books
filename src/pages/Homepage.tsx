import { Box, Typography } from '@mui/material'
import BookRecommender from '../component/BookRecommender'
import BookList from '../component/Books/BookList'
import SearchedBookInfo from '../component/Books/SearchedBookInfo'
import Header from '../component/header/Header'

const Homepage = () => {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100vw', gap: 3, p: 2 }}>
      <Header />
      <Typography variant="body1" sx={{ textAlign: 'justify', maxWidth: '550px', px: 2 }}>
        Inserisci il titolo e/o l'autore di un libro che ti è piaciuto, proveremo a consigliarti la tua prossima lettura!
      </Typography>
      {/* <BookInput /> */}
      <BookRecommender />
      <SearchedBookInfo />
      <BookList />
    </Box>
  )
}

export default Homepage
