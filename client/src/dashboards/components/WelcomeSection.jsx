// Welcome section with user name and inspirational quote
// Layout logic: Premium welcome section with gradient backgrounds, better typography, and animations
import React from 'react';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { motion } from 'framer-motion';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

const quotes = [
  "Travel is the only thing you buy that makes you richer.",
  "The world is a book, and those who do not travel read only one page.",
  "Adventure awaits. Go find it!",
  "Collect moments, not things.",
  "To travel is to live.",
  "Wanderlust is a curable disease.",
  "We travel not to escape life, but for life not to escape us.",
];

export default function WelcomeSection({ user }) {
  const quote = quotes[Math.floor(Math.random() * quotes.length)];
  
  return (
    <Box sx={{ mb: 5, mt: 0 }}>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <Box
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
            borderRadius: '20px',
            p: 4,
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 15px 40px rgba(102, 126, 234, 0.2)',
            border: '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(10px)',
            '&:before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: 0,
              width: '40%',
              height: '100%',
              background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
              pointerEvents: 'none',
            },
            '&:after': {
              content: '""',
              position: 'absolute',
              bottom: 0,
              left: -100,
              width: 300,
              height: 300,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.05)',
              pointerEvents: 'none',
            }
          }}
        >
          <Box sx={{ position: 'relative', zIndex: 2 }}>
            <Box display="flex" alignItems="center" mb={2}>
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: '12px',
                  background: 'rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(10px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mr: 2,
                }}
              >
                <TravelExploreIcon sx={{ color: '#ffffff', fontSize: 28 }} />
              </Box>
              <Box>
                <Typography
                  variant="h4"
                  fontWeight={900}
                  sx={{
                    color: '#ffffff',
                    letterSpacing: '-0.5px',
                    textShadow: '0 2px 10px rgba(0,0,0,0.1)',
                  }}
                >
                  Welcome back, {user?.name?.split(' ')[0] || 'Traveler'}! 👋
                </Typography>
              </Box>
            </Box>

            <Typography
              variant="h6"
              sx={{
                color: 'rgba(255,255,255,0.95)',
                fontStyle: 'italic',
                fontWeight: 500,
                mb: 2.5,
                fontSize: '1.1rem',
                lineHeight: 1.6,
                maxWidth: '600px',
              }}
            >
              "{quote}"
            </Typography>

            <Box display="flex" gap={2} flexWrap="wrap">
              <Button
                variant="contained"
                sx={{
                  background: 'rgba(255,255,255,0.95)',
                  color: '#667eea',
                  fontWeight: 700,
                  borderRadius: '10px',
                  px: 3,
                  py: 1.2,
                  textTransform: 'none',
                  fontSize: '1rem',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
                  '&:hover': {
                    background: '#ffffff',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 12px 30px rgba(0,0,0,0.2)',
                  }
                }}
                endIcon={<ArrowForwardIcon sx={{ fontSize: 18 }} />}
              >
                Start Exploring
              </Button>
              <Button
                variant="outlined"
                sx={{
                  borderColor: 'rgba(255,255,255,0.5)',
                  color: '#ffffff',
                  fontWeight: 700,
                  borderRadius: '10px',
                  px: 3,
                  py: 1.2,
                  textTransform: 'none',
                  fontSize: '1rem',
                  transition: 'all 0.3s ease',
                  backdropFilter: 'blur(10px)',
                  '&:hover': {
                    borderColor: '#ffffff',
                    background: 'rgba(255,255,255,0.1)',
                  }
                }}
              >
                View My Trips
              </Button>
            </Box>
          </Box>
        </Box>
      </motion.div>
    </Box>
  );
}
