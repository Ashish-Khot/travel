// opentripmap.js - Enhanced OpenTripMap API integration with fallbacks
const express = require('express');
const axios = require('axios');
const router = express.Router();

// Use environment variable or default API key
const OPENTRIPMAP_API_KEY = process.env.OPENTRIPMAP_API_KEY || '5ae2e3f221c38a28845f05b621d821dbc5e99f718b7311572cceb893';

console.log('✅ OpenTripMap API Key loaded:', OPENTRIPMAP_API_KEY.substring(0, 10) + '...');

// Fetch places by search (city or keyword)
router.get('/search', async (req, res) => {
  const { query = '', lat, lon, radius = 10000, limit = 12 } = req.query;
  
  console.log('🔍 Search request:', { query, lat, lon, radius, limit });
  
  try {
    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required', features: [] });
    }

    let searchLat = lat, searchLon = lon;
    
    // If lat/lon not provided, get city coordinates first
    if (!lat || !lon) {
      try {
        console.log(`📍 Getting coordinates for: ${query}`);
        const geoUrl = `https://api.opentripmap.com/0.1/en/places/geoname?name=${encodeURIComponent(query)}&apikey=${OPENTRIPMAP_API_KEY}`;
        const geoRes = await axios.get(geoUrl, { timeout: 5000 });
        
        if (geoRes.data && geoRes.data.lat && geoRes.data.lon) {
          searchLat = geoRes.data.lat;
          searchLon = geoRes.data.lon;
          console.log(`✅ Found coordinates: ${searchLat}, ${searchLon}`);
        } else {
          throw new Error('City not found');
        }
      } catch (geoErr) {
        console.log('⚠️ Geolocation failed, trying Wikipedia:', geoErr.message);
        
        // Fallback to Wikipedia for city info
        try {
          const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
          const wikiRes = await axios.get(wikiUrl, { timeout: 5000 });
          const w = wikiRes.data;
          
          if (w && w.title && w.extract) {
            return res.json({ 
              features: [{
                properties: {
                  name: w.title,
                  description: w.extract,
                  image: w.thumbnail?.source || w.originalimage?.source || 'https://upload.wikimedia.org/wikipedia/commons/a/ac/No_image_available.svg',
                  xid: null,
                  kinds: 'Wikipedia',
                },
                geometry: { coordinates: [null, null] },
              }]
            });
          }
        } catch (wikiErr) {
          console.log('⚠️ Wikipedia fallback also failed:', wikiErr.message);
        }
        
        return res.status(404).json({ 
          error: `Location "${query}" not found. Try a different city name.`,
          features: [],
          suggestions: ['Try searching by major city names like: Delhi, Mumbai, Bangalore, Goa, Jaipur, Agra']
        });
      }
    }
    
    // Now fetch places by radius
    let features = [];
    if (searchLat && searchLon) {
      try {
        console.log(`🗺️ Fetching places around: ${searchLat}, ${searchLon}`);
        const radiusUrl = `https://api.opentripmap.com/0.1/en/places/radius?radius=${radius}&lon=${searchLon}&lat=${searchLat}&limit=${limit}&apikey=${OPENTRIPMAP_API_KEY}`;
        const { data } = await axios.get(radiusUrl, { timeout: 8000 });
        features = data.features || [];
        
        // Enrich each feature with better images from Wikipedia
        features = await Promise.all(features.map(async (feature) => {
          try {
            // Try to get image from place details
            if (feature.properties?.xid) {
              try {
                const detailUrl = `https://api.opentripmap.com/0.1/en/places/xid/${feature.properties.xid}?apikey=${OPENTRIPMAP_API_KEY}`;
                const detailRes = await axios.get(detailUrl, { timeout: 3000 });
                if (detailRes.data?.preview?.source) {
                  feature.properties.image = detailRes.data.preview.source;
                  return feature;
                }
              } catch (e) {
                // Continue to Wikipedia fallback
              }
            }
            
            // Fallback to Wikipedia image for the place name
            const placeName = feature.properties?.name;
            if (placeName) {
              try {
                const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(placeName)}`;
                const wikiRes = await axios.get(wikiUrl, { timeout: 2000 });
                if (wikiRes.data?.thumbnail?.source) {
                  feature.properties.image = wikiRes.data.thumbnail.source;
                }
              } catch (e) {
                // Use default if both fail
              }
            }
            
            // Set default if no image found
            if (!feature.properties.image) {
              feature.properties.image = `https://via.placeholder.com/400x300?text=${encodeURIComponent(feature.properties?.name || 'Destination')}`;
            }
            
            return feature;
          } catch (err) {
            return feature;
          }
        }));
        
        console.log(`✅ Found ${features.length} destinations`);
      } catch (radiusErr) {
        console.log('⚠️ Radius search failed:', radiusErr.message);
        
        // If radius search fails, try Wikipedia again
        try {
          const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
          const wikiRes = await axios.get(wikiUrl, { timeout: 5000 });
          const w = wikiRes.data;
          
          if (w && w.title && w.extract) {
            features = [{
              properties: {
                name: w.title,
                description: w.extract,
                image: w.thumbnail?.source || w.originalimage?.source || 'https://upload.wikimedia.org/wikipedia/commons/a/ac/No_image_available.svg',
                xid: null,
                kinds: 'Wikipedia',
              },
              geometry: { coordinates: [searchLon, searchLat] },
            }];
          }
        } catch (e) {
          console.log('⚠️ All fallbacks failed');
        }
      }
    }
    
    // Return results
    return res.json({ 
      features,
      count: features.length,
      query,
      location: { lat: searchLat, lon: searchLon }
    });
    
  } catch (err) {
    console.error('❌ Search error:', err.message);
    res.status(500).json({ 
      error: 'Failed to search destinations',
      details: err.message,
      features: []
    });
  }
});

// Fetch place details by xid
router.get('/place/:xid', async (req, res) => {
  const { xid } = req.params;
  
  console.log(`📌 Fetching details for XID: ${xid}`);
  
  try {
    const url = `https://api.opentripmap.com/0.1/en/places/xid/${xid}?apikey=${OPENTRIPMAP_API_KEY}`;
    const { data } = await axios.get(url, { timeout: 5000 });
    console.log(`✅ Fetched details for: ${data.name}`);
    res.json(data);
  } catch (err) {
    console.error('❌ Place details error:', err.message);
    res.status(500).json({ 
      error: 'Failed to fetch place details',
      details: err.message
    });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    apiKeyConfigured: !!OPENTRIPMAP_API_KEY,
    apiKeyPreview: OPENTRIPMAP_API_KEY.substring(0, 10) + '...'
  });
});

// Get popular destinations (fallback sample data)
router.get('/popular', (req, res) => {
  const popularDestinations = [
    { 
      name: 'Taj Mahal', 
      city: 'Agra', 
      country: 'India',
      lat: 27.1751,
      lon: 78.0421,
      rating: 4.8,
      description: 'One of the Seven Wonders of the World, built by Mughal emperor Shah Jahan',
      category: 'Monument,Historic'
    },
    { 
      name: 'Gateway of India',
      city: 'Mumbai',
      country: 'India', 
      lat: 18.9220,
      lon: 72.8347,
      rating: 4.5,
      description: 'Iconic arch monument and principal landmark of Mumbai',
      category: 'Monument,Landmark'
    },
    {
      name: 'Goa Beach',
      city: 'Goa',
      country: 'India',
      lat: 15.3333,
      lon: 73.8333,
      rating: 4.4,
      description: 'Beautiful tropical beaches with white sand and crystal clear waters',
      category: 'Beach,Nature'
    },
    {
      name: 'Jaipur City Palace',
      city: 'Jaipur',
      country: 'India',
      lat: 26.9243,
      lon: 75.8230,
      rating: 4.3,
      description: 'Royal residence with Mughal and Western architecture blend',
      category: 'Monument,Heritage'
    },
    {
      name: 'Hawa Mahal',
      city: 'Jaipur',
      country: 'India',
      lat: 26.9239,
      lon: 75.8273,
      rating: 4.6,
      description: 'Pink sandstone structure famous for 953 small windows',
      category: 'Monument,Historic'
    }
  ];
  
  console.log('📍 Returning popular destinations');
  res.json(popularDestinations);
});

module.exports = router;
