import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Box, Card, Typography, Chip, Rating, Paper } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { motion } from 'framer-motion';

// Import marker icons
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const PremiumDestinationMap = ({ destinations = [], center = { lat: 36.3932, lng: 25.4615 }, zoom = 2, onMarkerClick = null }) => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markersRef = useRef([]);
  const [hoveredMarker, setHoveredMarker] = useState(null);

  // Fix default marker icon
  useEffect(() => {
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: markerIcon2x,
      iconUrl: markerIcon,
      shadowUrl: markerShadow,
    });
  }, []);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Initialize map
    if (!map.current) {
      map.current = L.map(mapContainer.current).setView([center.lat, center.lng], zoom);

      // Premium tile layer with smooth styling
      L.tileLayer('https://{s}.basemaps.cartocdn.com/positron/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors, &copy; CartoDB',
        maxZoom: 19,
        opacity: 0.95,
      }).addTo(map.current);
    }

    // Clear old markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add destination markers
    destinations.forEach((dest, index) => {
      if (!dest.lat || !dest.lon) return;

      // Create custom premium icon
      const premiumIcon = L.divIcon({
        html: `
          <div style="
            background: linear-gradient(135deg, #4F8A8B 0%, #2d5a5b 100%);
            border: 3px solid white;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            color: white;
            font-size: 16px;
            box-shadow: 0 4px 12px rgba(79, 138, 139, 0.5);
            cursor: pointer;
            transition: all 0.3s ease;
          " class="premium-marker">
            <span>📍</span>
          </div>
        `,
        iconSize: [46, 46],
        iconAnchor: [23, 46],
        popupAnchor: [0, -46],
        className: 'premium-marker-wrapper',
      });

      const marker = L.marker([dest.lat, dest.lon], { icon: premiumIcon });

      // Premium popup content
      const popupContent = `
        <div style="
          border-radius: 12px;
          overflow: hidden;
          min-width: 280px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        ">
          <img src="${dest.image || '/fallback-destination.jpg'}" alt="${dest.name}" style="
            width: 100%;
            height: 160px;
            object-fit: cover;
          " />
          <div style="padding: 16px; background: white;">
            <h3 style="
              margin: 0 0 8px 0;
              font-size: 16px;
              font-weight: 700;
              color: #1a1a1a;
            ">${dest.name}</h3>
            <div style="
              font-size: 12px;
              color: #6B7280;
              margin-bottom: 10px;
            ">${dest.city || 'City'} • ${dest.country || 'Country'}</div>
            <div style="
              display: flex;
              align-items: center;
              gap: 8px;
              margin-bottom: 10px;
            ">
              <span style="color: #F9ED69;">⭐</span>
              <span style="font-weight: 600; color: #1a1a1a;">${(dest.rating || 0).toFixed(1)}</span>
              <span style="color: #6B7280;">Rating</span>
            </div>
            <p style="
              margin: 0;
              font-size: 12px;
              color: #6B7280;
              line-height: 1.5;
              max-height: 60px;
              overflow: hidden;
            ">${(dest.description || '').substring(0, 100)}...</p>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: 'premium-popup',
        offset: L.point(0, -46),
      });

      marker.on('click', () => {
        if (onMarkerClick) {
          onMarkerClick(dest);
        }
      });

      marker.on('mouseover', () => {
        setHoveredMarker(index);
      });

      marker.on('mouseout', () => {
        setHoveredMarker(null);
      });

      marker.addTo(map.current);
      markersRef.current.push(marker);
    });

    // Fit bounds if destinations exist
    if (destinations.length > 0) {
      const validDestinations = destinations.filter(d => d.lat && d.lon);
      if (validDestinations.length > 0) {
        const bounds = L.latLngBounds(validDestinations.map(d => [d.lat, d.lon]));
        map.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
      }
    }
  }, [destinations, zoom, center, onMarkerClick]);

  return (
    <Box
      sx={{
        position: 'relative',
        height: '500px',
        width: '100%',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(79, 138, 139, 0.15)',
        border: '2px solid rgba(79, 138, 139, 0.1)',
      }}
    >
      <div
        ref={mapContainer}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: '100%',
          height: '100%',
        }}
      />

      {/* Legend */}
      <Paper
        elevation={4}
        sx={{
          position: 'absolute',
          bottom: 20,
          left: 20,
          p: 2,
          borderRadius: '12px',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          zIndex: 1000,
          minWidth: '200px',
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#1a1a1a' }}>
          Map Legend
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Box
            sx={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #4F8A8B 0%, #2d5a5b 100%)',
              border: '2px solid white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              color: 'white',
            }}
          >
            📍
          </Box>
          <Typography variant="caption" sx={{ color: '#6B7280' }}>
            Destination
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: '#6B7280', lineHeight: 1.6 }}>
          👉 Click a marker to view details. Hover over clusters to see contained destinations.
        </Typography>
      </Paper>

      {/* Attribution */}
      <Box
        sx={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 1000,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          p: '4px 8px',
          borderRadius: '6px',
          fontSize: '10px',
          color: '#6B7280',
        }}
      >
        📍 Interactive Map
      </Box>
    </Box>
  );
};

export default PremiumDestinationMap;
