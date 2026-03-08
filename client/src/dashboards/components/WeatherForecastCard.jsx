// WeatherForecastCard.jsx
// Modern weather forecast card for dashboard
import React, { useEffect, useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import WbSunnyRoundedIcon from '@mui/icons-material/WbSunnyRounded';
import CloudQueueRoundedIcon from '@mui/icons-material/CloudQueueRounded';
import AcUnitRoundedIcon from '@mui/icons-material/AcUnitRounded';
import ThunderstormRoundedIcon from '@mui/icons-material/ThunderstormRounded';
import WaterDropRoundedIcon from '@mui/icons-material/WaterDropRounded';
import NightlightRoundedIcon from '@mui/icons-material/NightlightRounded';
import { motion } from 'framer-motion';


const API_KEY = 'b3d31044024d27916dfdcd9a4530b279';
const DEFAULT_LOCATION = 'Santorini, Greece';


function getIconByWeatherCodeAndTemp(code, temp, isNight = false) {
  // Thunderstorm
  if (code >= 200 && code < 300) return <ThunderstormRoundedIcon sx={{ color: '#616161', fontSize: 40 }} />;
  // Drizzle/Rain
  if (code >= 300 && code < 600) return <WaterDropRoundedIcon sx={{ color: '#2196f3', fontSize: 40 }} />;
  // Snow
  if (code >= 600 && code < 700) return <AcUnitRoundedIcon sx={{ color: '#90caf9', fontSize: 40 }} />;
  // Atmosphere (fog, mist)
  if (code >= 700 && code < 800) return <CloudQueueRoundedIcon sx={{ color: '#bdbdbd', fontSize: 40 }} />;
  // Clear
  if (code === 800) {
    if (isNight) return <NightlightRoundedIcon sx={{ color: '#ffd600', fontSize: 40 }} />;
    if (temp >= 35) return <WbSunnyRoundedIcon sx={{ color: '#ff5722', fontSize: 40 }} />; // Hot
    if (temp <= 0) return <AcUnitRoundedIcon sx={{ color: '#90caf9', fontSize: 40 }} />; // Freezing
    return <WbSunnyRoundedIcon sx={{ color: '#FDB813', fontSize: 40 }} />;
  }
  // Clouds
  if (code > 800) {
    if (temp <= 0) return <AcUnitRoundedIcon sx={{ color: '#90caf9', fontSize: 40 }} />;
    return <CloudQueueRoundedIcon sx={{ color: '#90caf9', fontSize: 40 }} />;
  }
  return <CloudQueueRoundedIcon sx={{ color: '#90caf9', fontSize: 40 }} />;
}


export default function WeatherForecastCard({ onClick, clickable }) {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const location = DEFAULT_LOCATION;

  useEffect(() => {
    async function fetchWeather() {
      setLoading(true);
      setError('');
      try {
        // 1. Get geocoding for city name
        const geoRes = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(location)}&limit=1&appid=${API_KEY}`);
        const geoData = await geoRes.json();
        if (!geoData[0]) throw new Error('Location not found');
        const { lat, lon } = geoData[0];
        // 2. Get current weather
        const weatherRes = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
        const weatherData = await weatherRes.json();
        // 3. Get 5-day forecast
        const forecastRes = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
        const forecastData = await forecastRes.json();
        // Group forecast by day (get one per day, midday)
        const days = [];
        const usedDays = new Set();
        for (const entry of forecastData.list) {
          const date = new Date(entry.dt * 1000);
          const day = date.toLocaleDateString(undefined, { weekday: 'short' });
          const isNight = date.getHours() < 6 || date.getHours() > 18;
          if (!usedDays.has(day) && date.getHours() === 12) {
            days.push({
              day,
              temp: Math.round(entry.main.temp),
              code: entry.weather[0].id,
              isNight,
            });
            usedDays.add(day);
          }
          if (days.length === 5) break;
        }
        setWeather({
          temp: Math.round(weatherData.main.temp),
          code: weatherData.weather[0].id,
          desc: weatherData.weather[0].main,
          location: `${geoData[0].name}, ${geoData[0].country}`,
          isNight: weatherData.weather[0].icon && weatherData.weather[0].icon.includes('n'),
        });
        setForecast(days);
      } catch (err) {
        setError('Unable to fetch weather.');
      } finally {
        setLoading(false);
      }
    }
    fetchWeather();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
    >
      <Card
        sx={{
          borderRadius: '20px',
          boxShadow: '0 15px 40px rgba(100, 150, 200, 0.15)',
          minWidth: 340,
          maxWidth: 420,
          width: '100%',
          mb: 4,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          border: '1px solid rgba(255,255,255,0.2)',
          px: 3,
          py: 3,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          cursor: clickable ? 'pointer' : 'default',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative',
          overflow: 'hidden',
          '&:before': {
            content: '""',
            position: 'absolute',
            top: -50,
            right: -50,
            width: 200,
            height: 200,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.1)',
            pointerEvents: 'none',
          },
          '&:hover': clickable ? { 
            boxShadow: '0 25px 50px rgba(100, 150, 200, 0.25)',
            transform: 'translateY(-8px)',
          } : {},
        }}
        onClick={clickable ? onClick : undefined}
      >
        <CardContent sx={{ p: 0, position: 'relative', zIndex: 1 }}>
          <Box display="flex" alignItems="center" mb={2.5}>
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
              <CloudQueueRoundedIcon sx={{ color: '#ffffff', fontSize: 28 }} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={800} sx={{ color: '#ffffff', letterSpacing: '0.3px' }}>
                Weather Forecast
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>
                Your next destination
              </Typography>
            </Box>
          </Box>

          {loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={120}>
              <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>Loading...</Typography>
            </Box>
          ) : error ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={120}>
              <Typography sx={{ color: '#ff5252', fontWeight: 600 }}>{error}</Typography>
            </Box>
          ) : weather ? (
            <>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={3} pb={3} borderBottom="1px solid rgba(255,255,255,0.2)">
                <Box display="flex" flexDirection="column" alignItems="center" mr={2}>
                  {getIconByWeatherCodeAndTemp(weather.code, weather.temp, weather.isNight)}
                  <Typography 
                    variant="h3" 
                    fontWeight={900} 
                    sx={{
                      color: '#ffffff',
                      lineHeight: 1,
                      textShadow: '0 2px 10px rgba(0,0,0,0.2)',
                    }}
                  >
                    {weather.temp}°
                  </Typography>
                </Box>
                <Box flex={1}>
                  <Typography sx={{ color: '#ffffff', fontWeight: 700, fontSize: '1rem' }}>
                    {weather.location}
                  </Typography>
                  <Typography sx={{ 
                    color: 'rgba(255,255,255,0.85)', 
                    fontWeight: 600, 
                    fontSize: '0.9rem',
                    mt: 0.5
                  }}>
                    {weather.desc}
                  </Typography>
                </Box>
              </Box>
              <Box>
                {forecast.map((d, idx) => (
                  <Box 
                    key={d.day} 
                    display="flex" 
                    alignItems="center" 
                    justifyContent="space-between" 
                    mb={1.5}
                    p={1.2}
                    borderRadius="10px"
                    sx={{
                      background: 'rgba(255,255,255,0.08)',
                      backdropFilter: 'blur(10px)',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        background: 'rgba(255,255,255,0.15)',
                      }
                    }}
                  >
                    <Typography 
                      variant="body2" 
                      fontWeight={700} 
                      sx={{ 
                        color: 'rgba(255,255,255,0.9)',
                        minWidth: 50,
                      }}
                    >
                      {d.day}
                    </Typography>
                    <Box display="flex" alignItems="center">
                      {getIconByWeatherCodeAndTemp(d.code, d.temp, d.isNight)}
                      <Typography 
                        variant="body2" 
                        fontWeight={800} 
                        ml={1.5} 
                        sx={{ 
                          color: '#ffffff',
                          fontSize: '1rem',
                        }}
                      >
                        {d.temp}°C
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </>
          ) : null}
        </CardContent>
      </Card>
    </motion.div>
  );
}
