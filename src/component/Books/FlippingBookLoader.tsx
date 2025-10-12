import { Box } from '@mui/material';
import { keyframes, styled } from '@mui/system';

const flip = keyframes`
  0% {
    transform: perspective(2000px) rotateY(0deg);
  }
  50% {
    transform: perspective(2000px) rotateY(-180deg);
  }
  100% {
    transform: perspective(2000px) rotateY(-180deg);
  }
`;

const Book = styled('div')(({ theme }) => ({
  width: '60px',
  height: '45px',
  position: 'relative',
  perspective: '150px',
  '&::before': {
    content: '""',
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: '3px',
    background: theme.palette.primary.light,
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: '3px',
    background: theme.palette.primary.main,
    animation: `${flip} 1.2s infinite ease-in-out`,
    transformOrigin: '0% 50%',
  },
}));

const FlippingBookLoader = () => {
  return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><Book /></Box>;
};

export default FlippingBookLoader;