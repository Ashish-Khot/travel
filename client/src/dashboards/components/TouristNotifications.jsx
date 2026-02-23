import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import api from '../../api';

export default function TouristNotifications({ onReview }) {
  const [notifications, setNotifications] = useState([]);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [replyValue, setReplyValue] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
    // Refresh notifications every 10 seconds
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications/tourist');
      console.log('[TouristNotifications] Fetched notifications:', res.data.notifications);
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error('[TouristNotifications] Failed to fetch notifications:', err);
      setNotifications([]);
    }
  };

  const handleReplyClick = (notif, action) => {
    setSelectedNotif({ ...notif, action });
    setReplyValue('');
    setReplyDialogOpen(true);
  };

  const handleSendReply = async () => {
    setLoading(true);
    try {
      console.log('[TouristNotifications] Sending reply:', {
        notificationId: selectedNotif.id,
        action: selectedNotif.action,
        message: replyValue
      });
      
      await api.post('/notifications/tourist/respond', {
        notificationId: selectedNotif.id,
        action: selectedNotif.action,
        message: replyValue
      });
      
      setNotifications((prev) => prev.filter((n) => n.id !== selectedNotif.id));
      setReplyDialogOpen(false);
      
      const actionText = selectedNotif.action === 'accept' ? 'confirmed' : 'declined';
      setSnackbar({ 
        open: true, 
        message: `You have ${actionText} the tour completion.`, 
        severity: selectedNotif.action === 'accept' ? 'success' : 'info' 
      });
    } catch (err) {
      console.error('[TouristNotifications] Failed to send reply:', err);
      setSnackbar({ 
        open: true, 
        message: 'Failed to respond to notification: ' + (err.response?.data?.error || err.message), 
        severity: 'error' 
      });
    }
    setLoading(false);
  };

  return (
    <Box sx={{ p: 3, maxWidth: '900px', mx: 'auto' }}>
      <Typography variant="h5" fontWeight={700} mb={3}>📬 Notifications</Typography>
      
      {notifications.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', bgcolor: '#f9fafb', border: '2px dashed #e5e7eb' }}>
          <Typography variant="body1" color="text.secondary" fontWeight={600}>
            ✨ No pending notifications
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            You'll see tour completion requests and other updates here
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={2}>
          {notifications.map((notif) => (
            <Paper 
              key={notif.id} 
              sx={{ 
                p: 3, 
                display: 'flex', 
                flexDirection: 'column', 
                gap: 2,
                bgcolor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: 3,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  borderColor: '#1976d2'
                }
              }}
            >
              {/* Header */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <Box sx={{ display: 'flex', gap: 2, flex: 1 }}>
                  <Avatar sx={{ bgcolor: '#dbeafe', color: '#1976d2', fontWeight: 700, width: 48, height: 48 }}>
                    {notif.guideName?.charAt(0)?.toUpperCase() || '?'}
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle1" fontWeight={700}>
                      📍 {notif.tourName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      From: <strong>{notif.guideName}</strong>
                    </Typography>
                  </Box>
                </Box>
                <Chip 
                  label="⏳ Pending" 
                  size="small"
                  sx={{ 
                    bgcolor: '#fef3c7', 
                    color: '#92400e',
                    fontWeight: 700
                  }} 
                />
              </Box>

              {/* Message */}
              <Box sx={{ 
                p: 2.5, 
                bgcolor: '#f9fafb', 
                borderRadius: 2, 
                borderLeft: '4px solid #1976d2',
                fontStyle: 'italic',
                color: '#374151'
              }}>
                <Typography variant="body2">
                  💬 {notif.message}
                </Typography>
              </Box>

              {/* Action Buttons */}
              <Stack 
                direction="row" 
                spacing={2} 
                sx={{ 
                  mt: 1,
                  flexWrap: 'wrap',
                  gap: 2
                }}
              >
                <Button 
                  variant="contained"
                  sx={{
                    flex: 1,
                    minWidth: 150,
                    bgcolor: '#10b981',
                    textTransform: 'none',
                    fontWeight: 700,
                    borderRadius: 2,
                    padding: '10px 20px',
                    '&:hover': {
                      bgcolor: '#059669'
                    }
                  }}
                  onClick={() => handleReplyClick(notif, 'accept')}
                >
                  ✅ Yes, Tour is Complete
                </Button>

                <Button 
                  variant="outlined"
                  sx={{
                    flex: 1,
                    minWidth: 150,
                    borderColor: '#06b6d4',
                    color: '#06b6d4',
                    textTransform: 'none',
                    fontWeight: 700,
                    borderRadius: 2,
                    padding: '10px 20px',
                    '&:hover': {
                      bgcolor: '#cffafe',
                      borderColor: '#06b6d4'
                    }
                  }}
                  onClick={() => handleReplyClick(notif, 'decline')}
                >
                  ❌ Not Ready / Need Info
                </Button>
              </Stack>

              {/* Info Text */}
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                💡 Confirm if tour is complete to proceed to reviews, or let us know if you need more time
              </Typography>
            </Paper>
          ))}
        </Stack>
      )}

      {/* Reply Dialog */}
      <Dialog open={replyDialogOpen} onClose={() => setReplyDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, fontSize: 18 }}>
          {selectedNotif?.action === 'accept' ? '✅ Confirm Tour Completion' : '❌ Explain Why Not Ready'}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
            Tour: <strong>{selectedNotif?.tourName}</strong> - Guide: <strong>{selectedNotif?.guideName}</strong>
          </Typography>
          
          {selectedNotif?.action === 'accept' ? (
            <>
              <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                Please confirm that you have completed this tour with the guide and are ready to leave a review.
              </Typography>
              <Box sx={{ 
                p: 2, 
                bgcolor: '#dcfce7', 
                borderRadius: 2, 
                border: '1px solid #bbf7d0',
                mb: 2 
              }}>
                <Typography variant="body2" color="#065f46">
                  ✅ Review section will be available after confirmation
                </Typography>
              </Box>
            </>
          ) : (
            <>
              <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                Why are you not ready to confirm? (Optional)
              </Typography>
              <Box
                component="textarea"
                sx={{
                  width: '100%',
                  p: 2,
                  border: '1px solid #e5e7eb',
                  borderRadius: 2,
                  fontFamily: 'inherit',
                  fontSize: '0.9rem',
                  resize: 'vertical',
                  minHeight: 100,
                  '&:focus': {
                    outline: 'none',
                    borderColor: '#1976d2',
                    boxShadow: '0 0 0 3px rgba(25, 118, 210, 0.1)'
                  }
                }}
                placeholder="Let the guide know what you need..."
                value={replyValue}
                onChange={(e) => setReplyValue(e.target.value)}
              />
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button 
            onClick={() => setReplyDialogOpen(false)} 
            disabled={loading}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSendReply}
            variant="contained"
            disabled={loading}
            sx={{ 
              textTransform: 'none', 
              fontWeight: 700,
              minWidth: 120,
              bgcolor: selectedNotif?.action === 'accept' ? '#10b981' : '#ef4444',
              '&:hover': {
                bgcolor: selectedNotif?.action === 'accept' ? '#059669' : '#dc2626'
              }
            }}
          >
            {loading ? 'Sending...' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={4000} 
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity} 
          sx={{ width: '100%', fontWeight: 600 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
