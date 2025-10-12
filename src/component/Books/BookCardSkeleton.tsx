import { Box, Card, CardContent, Skeleton } from '@mui/material';

const BookCardSkeleton = () => {
  return (
    <Card sx={{ display: 'flex', width: '100%', height: 200 }}>
      <Skeleton variant="rectangular" sx={{ width: 130, flexShrink: 0 }} />
      <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <CardContent sx={{ flex: '1 0 auto' }}>
          <Skeleton variant="text" sx={{ fontSize: '1.5rem', width: '80%' }} />
          <Skeleton variant="text" sx={{ fontSize: '1rem', width: '50%', mb: 1 }} />
          <Skeleton variant="rectangular" width={80} height={24} sx={{ borderRadius: '16px' }} />
        </CardContent>
      </Box>
    </Card>
  );
};

export default BookCardSkeleton;