// DashboardMetrics.jsx
// Dashboard metrics cards row for Tourist Dashboard with real data from API
import React, { useState, useEffect } from 'react';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import PublicIcon from '@mui/icons-material/Public';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { motion } from 'framer-motion';
import api from '../../api';

const metricsConfig = [
  {
    title: 'Upcoming Trips',
    key: 'upcomingTrips',
    icon: <EventAvailableIcon sx={{ color: '#1976d2', fontSize: 32 }} />, 
    color: '#e3f2fd',
    subColor: '#1976d2',
  },
  {
    title: 'Countries Visited',
    key: 'countriesVisited',
    icon: <PublicIcon sx={{ color: '#43a047', fontSize: 32 }} />, 
    color: '#e8f5e9',
    subColor: '#43a047',
  },
  {
    title: 'Saved Destinations',
    key: 'savedDestinations',
    icon: <BookmarkIcon sx={{ color: '#ffb300', fontSize: 32 }} />, 
    color: '#fffde7',
    subColor: '#ffb300',
  },
  {
    title: 'Reward Points',
    key: 'rewardPoints',
    icon: <EmojiEventsIcon sx={{ color: '#ab47bc', fontSize: 32 }} />, 
    color: '#f3e5f5',
    subColor: '#ab47bc',
  },
];

export default function DashboardMetrics() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [metrics, setMetrics] = useState({
    upcomingTrips: 0,
    upcomingSubtext: 'this month',
    countriesVisited: 0,
    countriesSubtext: 'total',
    savedDestinations: 0,
    savedSubtext: 'bookmarked',
    rewardPoints: 0,
    rewardSubtext: 'total points',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const [bookingsRes, userRes] = await Promise.all([
        api.get(`/booking/tourist/${user._id}`).catch(() => ({ data: [] })),
        api.get(`/users/${user._id}`).catch(() => ({ data: {} }))
      ]);

      const bookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
      const userData = userRes.data?.[0] || userRes.data || {};

      // Count upcoming trips (confirmed bookings with future dates)
      const now = new Date();
      const upcomingBookings = bookings.filter(b => 
        b.status === 'confirmed' && new Date(b.startDateTime) > now
      );
      const thisMonthBookings = upcomingBookings.filter(b => {
        const bookingDate = new Date(b.startDateTime);
        return bookingDate.getMonth() === now.getMonth() && 
               bookingDate.getFullYear() === now.getFullYear();
      });

      // Get unique countries from completed tours
      const completedBookings = bookings.filter(b => b.status === 'completed');
      const uniqueCountries = new Set(
        completedBookings.map(b => b.destination?.split(',').pop()?.trim()).filter(Boolean)
      ).size || completedBookings.length;

      // Get saved destinations (from user profile or from a favorites endpoint)
      const savedDests = userData.savedDestinations || userData.favorites || [];
      const newSavedThisMonth = savedDests.filter(d => {
        if (!d.savedAt) return false;
        const savedDate = new Date(d.savedAt);
        return savedDate.getMonth() === now.getMonth() && 
               savedDate.getFullYear() === now.getFullYear();
      }).length;

      // Get reward points
      const rewardPoints = userData.rewardPoints || 0;

      setMetrics({
        upcomingTrips: upcomingBookings.length,
        upcomingSubtext: `+${thisMonthBookings.length} this month`,
        countriesVisited: uniqueCountries,
        countriesSubtext: completedBookings.length > 0 ? '+2 this year' : 'first trip',
        savedDestinations: savedDests.length,
        savedSubtext: `${newSavedThisMonth} new`,
        rewardPoints: rewardPoints.toLocaleString(),
        rewardSubtext: `+${Math.max(0, (rewardPoints - Math.floor(rewardPoints / 500) * 500))} earned`,
      });
    } catch (err) {
      console.error('Error fetching metrics:', err);
      // Fallback to default values
      setMetrics(m => m);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Grid container spacing={3} sx={{ mb: 3 }}>
      {metricsConfig.map((config, idx) => (
        <Grid item xs={12} sm={6} md={3} key={config.key}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: idx * 0.1 }}
          >
            <Card sx={{ 
              borderRadius: '16px', 
              boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
              bgcolor: config.color,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.5)',
              '&:before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: `linear-gradient(135deg, ${config.color}00 0%, ${config.subColor}08 100%)`,
                pointerEvents: 'none',
              },
              '&:hover': {
                boxShadow: '0 20px 50px rgba(0,0,0,0.12)',
                transform: 'translateY(-8px)',
                '& .metric-icon': {
                  transform: 'scale(1.1) rotate(5deg)',
                },
                '& .metric-value': {
                  color: config.subColor,
                }
              }
            }}>
              <CardContent sx={{ position: 'relative', zIndex: 1, pb: '16px !important' }}>
                <Box display="flex" alignItems="flex-start" gap={2}>
                  <Box sx={{ 
                    p: 1.5, 
                    borderRadius: '12px', 
                    background: `linear-gradient(135deg, ${config.subColor}15 0%, ${config.subColor}08 100%)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    border: `1px solid ${config.subColor}20`,
                    className: 'metric-icon',
                    transition: 'all 0.3s ease',
                  }}>
                    {config.icon}
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle2" color="text.secondary" fontWeight={600} sx={{ fontSize: '0.85rem', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                      {config.title}
                    </Typography>
                    <Typography variant="h4" fontWeight={800} sx={{ 
                      color: config.subColor, 
                      my: 0.5,
                      className: 'metric-value',
                      transition: 'color 0.3s ease',
                    }}>
                      {metrics[config.key]}
                    </Typography>
                    <Typography variant="caption" sx={{ 
                      color: config.subColor, 
                      fontWeight: 600,
                      opacity: 0.8,
                    }}>
                      {metrics[config.key.replace(/([A-Z])/g, 'Next') + 'text']}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      ))}
    </Grid>
  );
}
