import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import { Box, Typography } from '@mui/material';

const Header = () => {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <AutoStoriesIcon color="primary" sx={{ fontSize: '3rem' }} />
      <Typography variant='h1' component="h1" sx={{
        fontSize: '3rem',
        fontWeight: 'bold'
      }}>
        Books Match
      </Typography>
    </Box>
  )
}

export default Header;
