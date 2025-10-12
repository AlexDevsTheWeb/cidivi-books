import SearchIcon from '@mui/icons-material/Search';
import { Box } from '@mui/material';
import { keyframes } from '@mui/system';

const scanAnimation = keyframes`
  0% {
    transform: translateX(-20px) rotate(-15deg);
  }
  50% {
    transform: translateX(20px) rotate(15deg);
  }
  100% {
    transform: translateX(-20px) rotate(-15deg);
  }
`;

const MagnifyingGlassLoader = () => {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mt: 8 }}>
      <SearchIcon
        color="primary"
        sx={{ fontSize: '4rem', animation: `${scanAnimation} 1.5s infinite ease-in-out` }}
      />
    </Box>
  );
};

export default MagnifyingGlassLoader;