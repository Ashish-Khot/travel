import React, { useState, useEffect } from 'react';
import { Paper, Typography, Box, Button, Card, CardContent, Grid, TextField, Select, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Dialog, DialogTitle, DialogContent, DialogActions, Chip, CircularProgress } from '@mui/material';
import RateReviewIcon from '@mui/icons-material/RateReview';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import RestoreIcon from '@mui/icons-material/Restore';
import FlagIcon from '@mui/icons-material/Flag';
import ClearIcon from '@mui/icons-material/Clear';
import api from '../../src/api';

const ReviewManagement = () => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    hidden: '',
    flagged: '',
    search: ''
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  // Fetch reviews
  const fetchReviews = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('limit', pagination.limit);
      if (filters.status) params.append('status', filters.status);
      if (filters.hidden !== '') params.append('hidden', filters.hidden);
      if (filters.flagged !== '') params.append('flagged', filters.flagged);
      if (filters.search) params.append('search', filters.search);

      const response = await api.get(`/adminReview/all-reviews?${params}`);
      setReviews(response.data.reviews || []);
      setPagination(prev => ({ ...prev, page }));
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch stats
  const fetchStats = async () => {
    try {
      const response = await api.get('/adminReview/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  // Initial load
  useEffect(() => {
    fetchReviews(1);
    fetchStats();
  }, []);

  // Apply filters
  useEffect(() => {
    fetchReviews(1);
  }, [filters]);

  // Scan all reviews
  const handleScanAll = async () => {
    setScanning(true);
    try {
      const response = await api.post('/adminReview/scan-all');
      alert(`✅ Scanned ${response.data.scanned} reviews\n🚩 Flagged: ${response.data.flagged} reviews`);
      fetchReviews(pagination.page);
      fetchStats();
    } catch (error) {
      alert('Error scanning reviews');
    } finally {
      setScanning(false);
    }
  };

  // Hide review
  const handleHide = async (reviewId) => {
    const reason = prompt('Enter reason for hiding:');
    if (!reason) return;
    try {
      await api.put(`/adminReview/hide/${reviewId}`, { reason });
      alert('✅ Review hidden');
      fetchReviews(pagination.page);
      fetchStats();
    } catch (error) {
      alert('Error hiding review');
    }
  };

  // Unhide review
  const handleUnhide = async (reviewId) => {
    try {
      await api.put(`/adminReview/unhide/${reviewId}`);
      alert('✅ Review unhidden');
      fetchReviews(pagination.page);
      fetchStats();
    } catch (error) {
      alert('Error unhiding review');
    }
  };

  // Delete review
  const handleDelete = async (reviewId) => {
    if (!confirm('Are you sure?')) return;
    const reason = prompt('Enter reason for deletion:');
    if (!reason) return;
    try {
      await api.delete(`/adminReview/delete/${reviewId}`, { data: { reason } });
      alert('✅ Review deleted');
      fetchReviews(pagination.page);
      fetchStats();
    } catch (error) {
      alert('Error deleting review');
    }
  };

  // Restore review
  const handleRestore = async (reviewId) => {
    try {
      await api.put(`/adminReview/restore/${reviewId}`);
      alert('✅ Review restored');
      fetchReviews(pagination.page);
      fetchStats();
    } catch (error) {
      alert('Error restoring review');
    }
  };

  const getRiskBadgeColor = (confidence) => {
    if (confidence >= 80) return '#ef5350';
    if (confidence >= 50) return '#ff9800';
    if (confidence >= 30) return '#fbc02d';
    return '#66bb6a';
  };

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom sx={{ mb: 3 }}>
        📋 Review Management
      </Typography>

      {/* Statistics */}
      {stats && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={2.4}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography color="textSecondary" gutterBottom>Total Reviews</Typography>
                <Typography variant="h5">{stats.totalReviews}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Card sx={{ bgcolor: '#e8f5e9' }}>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography color="textSecondary" gutterBottom>Visible</Typography>
                <Typography variant="h5">{stats.visibleReviews}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Card sx={{ bgcolor: '#ffebee' }}>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography color="textSecondary" gutterBottom>Hidden</Typography>
                <Typography variant="h5">{stats.hiddenReviews}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Card sx={{ bgcolor: '#fff3e0' }}>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography color="textSecondary" gutterBottom>Flagged</Typography>
                <Typography variant="h5">{stats.flaggedReviews}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Card sx={{ bgcolor: '#f3e5f5' }}>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography color="textSecondary" gutterBottom>Deleted</Typography>
                <Typography variant="h5">{stats.deletedReviews}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Action Buttons */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2 }}>
        <Button
          variant="contained"
          color="primary"
          onClick={handleScanAll}
          disabled={scanning}
          startIcon={scanning ? <CircularProgress size={20} /> : <RateReviewIcon />}
        >
          {scanning ? 'Scanning...' : '🤖 AI Scan All'}
        </Button>
        <Button
          variant="outlined"
          onClick={() => { fetchReviews(pagination.page); fetchStats(); }}
        >
          🔄 Refresh
        </Button>
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        <Typography variant="h6" gutterBottom>🔍 Filters</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by place/comment..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Select
              fullWidth
              size="small"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <MenuItem value="">All Status</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
            </Select>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Select
              fullWidth
              size="small"
              value={filters.hidden}
              onChange={(e) => setFilters({ ...filters, hidden: e.target.value })}
            >
              <MenuItem value="">All (Visibility)</MenuItem>
              <MenuItem value="true">Hidden Only</MenuItem>
              <MenuItem value="false">Visible Only</MenuItem>
            </Select>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Select
              fullWidth
              size="small"
              value={filters.flagged}
              onChange={(e) => setFilters({ ...filters, flagged: e.target.value })}
            >
              <MenuItem value="">All (Flags)</MenuItem>
              <MenuItem value="true">Flagged Only</MenuItem>
              <MenuItem value="false">Safe Only</MenuItem>
            </Select>
          </Grid>
        </Grid>
      </Paper>

      {/* Reviews Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : reviews.length === 0 ? (
          <Box sx={{ p: 2, textAlign: 'center' }}>No reviews found</Box>
        ) : (
          <Table>
            <TableHead sx={{ bgcolor: '#f5f5f5' }}>
              <TableRow>
                <TableCell><strong>Place</strong></TableCell>
                <TableCell align="center"><strong>Rating</strong></TableCell>
                <TableCell><strong>Comment</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>AI Risk</strong></TableCell>
                <TableCell align="center"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reviews.map((review) => (
                <TableRow key={review._id} sx={{ '&:hover': { bgcolor: '#f5f5f5' } }}>
                  <TableCell>{review.place}</TableCell>
                  <TableCell align="center">⭐ {review.rating}</TableCell>
                  <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {review.comment?.substring(0, 60)}...
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={review.status}
                      color={review.status === 'approved' ? 'success' : review.status === 'pending' ? 'warning' : 'error'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {review.aiModeration?.isFlagged ? (
                      <Chip
                        icon={<FlagIcon />}
                        label={`${review.aiModeration.confidence}%`}
                        size="small"
                        sx={{ bgcolor: getRiskBadgeColor(review.aiModeration.confidence), color: '#fff' }}
                      />
                    ) : (
                      <Chip label="Safe" color="success" size="small" variant="outlined" />
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      onClick={() => {
                        setSelectedReview(review);
                        setOpenModal(true);
                      }}
                      variant="outlined"
                    >
                      View
                    </Button>
                    {!review.isHidden ? (
                      <Button
                        size="small"
                        color="error"
                        onClick={() => handleHide(review._id)}
                        sx={{ ml: 1 }}
                        startIcon={<VisibilityOffIcon />}
                      >
                        Hide
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        color="success"
                        onClick={() => handleUnhide(review._id)}
                        sx={{ ml: 1 }}
                        startIcon={<RestoreIcon />}
                      >
                        Show
                      </Button>
                    )}
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleDelete(review._id)}
                      sx={{ ml: 1 }}
                      startIcon={<DeleteIcon />}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TableContainer>

      {/* Detail Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="md" fullWidth>
        <DialogTitle>Review Details</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {selectedReview && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Place</Typography>
                <Typography variant="body1" fontWeight={600}>{selectedReview.place}</Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Rating</Typography>
                <Typography variant="body1">⭐ {selectedReview.rating}/5</Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Comment</Typography>
                <Typography variant="body2" sx={{ p: 1, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                  {selectedReview.comment}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Reviewer</Typography>
                <Typography variant="body2">{selectedReview.userId?.name || 'Unknown'}</Typography>
              </Box>
              {selectedReview.aiModeration && (
                <Paper sx={{ p: 2, bgcolor: selectedReview.aiModeration.isFlagged ? '#fff3e0' : '#e8f5e9' }}>
                  <Typography variant="subtitle2" fontWeight={600} gutterBottom>🤖 AI Analysis</Typography>
                  <Typography variant="body2">Status: {selectedReview.aiModeration.isFlagged ? '🚩 FLAGGED' : '✅ SAFE'}</Typography>
                  <Typography variant="body2">Confidence: {selectedReview.aiModeration.confidence}%</Typography>
                  {selectedReview.aiModeration.reason && (
                    <Typography variant="body2">Reason: {selectedReview.aiModeration.reason}</Typography>
                  )}
                </Paper>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenModal(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ReviewManagement;
