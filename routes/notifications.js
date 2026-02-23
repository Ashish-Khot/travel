// notifications.js
const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const Booking = require('../models/Booking');
const User = require('../models/User');

// In-memory notifications store for demo (replace with DB in production)
const notifications = [];

// Guide triggers a tour completion notification for a tourist
router.post('/guide/complete-tour', verifyToken, async (req, res) => {
  try {
    const { bookingId, message } = req.body;
    console.log('[NOTIFICATIONS] Guide sending tour completion notification:', { bookingId, message });
    
    const booking = await Booking.findById(bookingId).populate('touristId guideId');
    if (!booking) {
      console.log('[NOTIFICATIONS] Booking not found:', bookingId);
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    console.log('[NOTIFICATIONS] Booking found:', {
      _id: booking._id,
      touristId: booking.touristId._id.toString(),
      guideName: booking.guideId.name,
      destination: booking.destination
    });
    
    // Add notification for the tourist
    const notification = {
      id: `${Date.now()}_${bookingId}`,
      touristId: booking.touristId._id.toString(),
      guideName: booking.guideId.name,
      tourName: booking.destination,
      message: message || 'Tour is completed. Please confirm and leave a review.',
      bookingId: bookingId.toString(),
      status: 'pending',
      createdAt: new Date()
    };
    
    notifications.push(notification);
    console.log('[NOTIFICATIONS] Notification created:', notification);
    console.log('[NOTIFICATIONS] Total notifications in store:', notifications.length);
    
    res.json({ success: true, notification });
  } catch (err) {
    console.error('[NOTIFICATIONS] Error in /guide/complete-tour:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Tourist fetches their notifications
router.get('/tourist', verifyToken, async (req, res) => {
  try {
    const touristId = req.user.userId.toString();
    console.log('[NOTIFICATIONS] Fetching notifications for tourist:', touristId);
    const myNotifications = notifications.filter(n => n.touristId === touristId && n.status === 'pending');
    console.log('[NOTIFICATIONS] Found notifications:', myNotifications.length);
    res.json({ notifications: myNotifications });
  } catch (err) {
    console.error('[NOTIFICATIONS] Error in /tourist:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Tourist responds to a notification (accept/decline)
router.post('/tourist/respond', verifyToken, async (req, res) => {
  try {
    const { notificationId, action, message } = req.body; // action: 'accept' or 'decline'
    const touristId = req.user.userId.toString();
    
    console.log('[NOTIFICATIONS] Tourist responding:', { notificationId, action, touristId });
    
    const notif = notifications.find(n => n.id === notificationId);
    if (!notif) {
      console.log('[NOTIFICATIONS] Notification not found:', notificationId);
      return res.status(404).json({ error: 'Notification not found' });
    }
    
    // Verify tourist owns this notification
    if (notif.touristId !== touristId) {
      console.log('[NOTIFICATIONS] Access denied - not owner:', { notifTouristId: notif.touristId, requestTouristId: touristId });
      return res.status(403).json({ error: 'Access denied' });
    }
    
    notif.status = action === 'accept' ? 'accepted' : 'declined';
    notif.touristResponse = message || '';
    notif.respondedAt = new Date();
    
    console.log('[NOTIFICATIONS] Notification updated:', notif);
    
    // Optionally, trigger review flow or notify guide here
    res.json({ success: true, notification: notif });
  } catch (err) {
    console.error('[NOTIFICATIONS] Error in /tourist/respond:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

