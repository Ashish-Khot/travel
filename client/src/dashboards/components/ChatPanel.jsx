


import React, { useEffect, useState, useRef } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import SearchIcon from '@mui/icons-material/Search';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Button from '@mui/material/Button';
import EmojiEmotionsIcon from '@mui/icons-material/EmojiEmotions';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import DoneIcon from '@mui/icons-material/Done';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Tooltip, Popover, Grid } from '@mui/material';
import io from 'socket.io-client';
import api from '../../api';

const SOCKET_URL = 'http://localhost:3001';
const POST_TOUR_WINDOW_HOURS = 48;
const EMOJI_SET = ['😀', '😂', '😍', '🙏', '👍', '🎉', '❤️', '😢', '😘', '🤔', '✨', '🔥', '👌', '💯', '😎'];

export default function ChatPanel({ bookingId = null }) {
  const [guides, setGuides] = useState([]);
  const [filteredGuides, setFilteredGuides] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [user, setUser] = useState(null);
  const [chatId, setChatId] = useState(null);
  const [chatStatus, setChatStatus] = useState('ACTIVE');
  const [chatNotice, setChatNotice] = useState('');
  const [isInputDisabled, setIsInputDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [guideOnlineStatus, setGuideOnlineStatus] = useState({});
  const [emojiAnchorEl, setEmojiAnchorEl] = useState(null);
  const [readReceipts, setReadReceipts] = useState({});
  const [processedMessageIds, setProcessedMessageIds] = useState(new Set()); // Track added messages
  const [isSpecificBookingChat, setIsSpecificBookingChat] = useState(false); // Track if this is a booking-specific chat
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch user and guides - or just load specific booking if bookingId provided
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) setUser(JSON.parse(storedUser));
    const tourist = storedUser ? JSON.parse(storedUser) : null;

    // If bookingId is provided, load only that specific booking
    if (bookingId && tourist) {
      setIsSpecificBookingChat(true);
      api.get(`/booking/tourist/${tourist.userId || tourist._id}`)
        .then(res => {
          // Find the specific booking
          const booking = (res.data.bookings || []).find(b => b._id === bookingId);
          if (booking && booking.guideId) {
            // Extract guide from booking
            const guide = typeof booking.guideId === 'object' ? {
              ...booking.guideId,
              userId: booking.guideId._id || booking.guideId.userId,
              name: booking.guideId.name || booking.guideName || 'No Name',
              avatar: booking.guideId.avatar || '',
              country: booking.guideId.country || '',
            } : {
              userId: booking.guideId,
              name: booking.guideName || 'No Name',
              avatar: '',
              country: '',
            };
            setGuides([guide]);
            setFilteredGuides([guide]);
            // Auto-select this guide
            setSelectedGuide(guide);
          }
        })
        .catch(err => {
          console.error('Error loading booking:', err);
        });
    } else {
      // Standard flow: show all guides with bookings
      setIsSpecificBookingChat(false);
      if (tourist && tourist.role === 'tourist') {
        api.get(`/booking/tourist/${tourist.userId || tourist._id}`)
          .then(res => {
            // Extract unique guides from bookings
            // Flatten guideId and fallback to booking fields if needed
            const guides = (res.data.bookings || [])
              .map(b => {
                if (b.guideId && typeof b.guideId === 'object') {
                  return {
                    ...b.guideId,
                    userId: b.guideId._id || b.guideId.userId,
                    name: b.guideId.name || b.guideName || 'No Name',
                    avatar: b.guideId.avatar || '',
                    country: b.guideId.country || '',
                  };
                } else {
                  return {
                    userId: b.guideId,
                    name: b.guideName || 'No Name',
                    avatar: '',
                    country: '',
                  };
                }
              })
              .filter((v, i, a) => v && a.findIndex(t => t.userId === v.userId) === i);
            setGuides(guides);
            setFilteredGuides(guides);
          });
      } else {
        // fallback: show all guides
        api.get('/guide').then(res => {
          setGuides(res.data.guides || []);
          setFilteredGuides(res.data.guides || []);
        });
      }
    }
  }, [bookingId]);

  // Filter guides by search
  useEffect(() => {
    if (!search) {
      setFilteredGuides(guides);
    } else {
      setFilteredGuides(
        guides.filter(g =>
          g.name?.toLowerCase().includes(search.toLowerCase()) ||
          g.email?.toLowerCase().includes(search.toLowerCase()) ||
          g.country?.toLowerCase().includes(search.toLowerCase())
        )
      );
    }
  }, [search, guides]);

  // Fetch or create chat and messages when guide is selected
  useEffect(() => {
    if (!selectedGuide || !user || !selectedGuide.userId) return;
    setLoading(true);
    setError('');
    setInput('');
    setChatId(null);
    setMessages([]);
    setProcessedMessageIds(new Set()); // Reset processed messages
    setChatStatus('ACTIVE');
    // Always use touristId first, guideId second
    const isTourist = user.role === 'tourist';
    const touristId = isTourist ? (user.userId || user._id) : selectedGuide.userId;
    const guideId = isTourist ? selectedGuide.userId : user.userId;
    api.get(`/chat/direct/${touristId}/${guideId}`)
      .then(res => {
        if (!res.data.chatId) {
          setLoading(false);
          setError('Failed to load chat.');
          return;
        }
        // Only allow chat if user is a participant
        if (
          (user.userId === touristId || user._id === touristId || user.userId === guideId || user._id === guideId)
        ) {
          const fetchedMessages = res.data.messages || [];
          setChatId(res.data.chatId);
          setMessages(fetchedMessages);
          
          // Mark all fetched messages as processed to prevent duplicates from socket
          const messageIds = new Set(fetchedMessages.map(m => m._id?.toString()));
          setProcessedMessageIds(messageIds);
          
          setChatStatus(res.data.status || 'ACTIVE');
          setLoading(false);
          setError('');
        } else {
          setLoading(false);
          setError('You are not allowed to access this chat.');
        }
      })
      .catch(() => {
        setLoading(false);
        setError('Failed to load chat.');
      });
  }, [selectedGuide, user]);

  // Fetch chat status and messages when chatId changes
  // Only fetch for booking-based chats (not direct chats)
  // Direct chat messages are already loaded from /chat/direct/:touristId/:guideId
  // If you want to support booking-based chat, you can check for bookingId here
  // For now, skip this effect for direct chats

  // Socket.io setup for chat with typing and online status
  useEffect(() => {
    if (!chatId || !user) return;
    if (!socketRef.current) {
      socketRef.current = io(SOCKET_URL);
    }
    const myUserId = user.userId || user._id;
    socketRef.current.emit('joinRoom', { chatId, userId: myUserId });
    
    socketRef.current.off('newMessage');
    socketRef.current.on('newMessage', (msg) => {
      // Prevent duplicate messages by checking if already processed
      setProcessedMessageIds(prevIds => {
        const msgId = msg._id?.toString();
        if (prevIds.has(msgId)) {
          console.log(`[DEBUG] Duplicate message detected: ${msgId}, skipping`);
          return prevIds;
        }
        // Add to processed set and then add message
        const newIds = new Set([...prevIds, msgId]);
        setMessages(prev => [...prev, msg]);
        // Mark as read after receiving
        socketRef.current.emit('messageRead', { chatId, messageId: msg._id });
        return newIds;
      });
    });

    socketRef.current.off('userTyping');
    socketRef.current.on('userTyping', (data) => {
      setTypingUsers(prev => new Set([...prev, data.userId]));
    });

    socketRef.current.off('userStoppedTyping');
    socketRef.current.on('userStoppedTyping', (data) => {
      setTypingUsers(prev => {
        const updated = new Set(prev);
        updated.delete(data.userId);
        return updated;
      });
    });

    socketRef.current.off('guideOnlineStatus');
    socketRef.current.on('guideOnlineStatus', (data) => {
      setGuideOnlineStatus(prev => ({
        ...prev,
        [data.guideId]: data.isOnline
      }));
    });

    socketRef.current.off('messageRead');
    socketRef.current.on('messageRead', (data) => {
      setReadReceipts(prev => ({
        ...prev,
        [data.messageId]: data.readAt
      }));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.off('newMessage');
        socketRef.current.off('userTyping');
        socketRef.current.off('userStoppedTyping');
        socketRef.current.off('guideOnlineStatus');
        socketRef.current.off('messageRead');
      }
    };
  }, [chatId, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Chat status and input control
  useEffect(() => {
    let notice = '';
    let disabled = false;
    if (chatStatus === 'POST_TOUR') {
      notice = 'Chat is in post-tour mode.';
    }
    if (chatStatus === 'LOCKED') {
      notice = 'Chat is locked due to a dispute.';
      disabled = true;
    }
    if (chatStatus === 'CLOSED') {
      notice = 'Chat is closed. You can view previous messages.';
      disabled = true;
    }
    setChatNotice(notice);
    setIsInputDisabled(disabled);
  }, [chatStatus]);

  // Handle typing with debounce
  const handleInputChange = (e) => {
    const newInput = e.target.value;
    setInput(newInput);
    
    if (socketRef.current && selectedGuide) {
      socketRef.current.emit('typing', { 
        chatId, 
        userId: user.userId || user._id 
      });
    }
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (socketRef.current && selectedGuide) {
        socketRef.current.emit('stopTyping', { 
          chatId, 
          userId: user.userId || user._id 
        });
      }
    }, 2000);
  };

  // Prevent double send by debouncing handleSend
  const sendingRef = useRef(false);
  const handleSend = async () => {
    if (sendingRef.current) return;
    if (!input.trim() || !chatId || !user || isInputDisabled) return;
    sendingRef.current = true;
    setLoading(true);
    try {
      const isTourist = user.role === 'tourist';
      const touristId = isTourist ? (user.userId || user._id) : selectedGuide.userId;
      const guideId = isTourist ? selectedGuide.userId : user.userId;
      const messageContent = input; // Store before clearing
      
      let response = null;
      if (!selectedGuide?.bookingId) {
        response = await api.post(`/chat/direct/${touristId}/${guideId}/message`, {
          content: messageContent,
          messageType: 'TEXT'
        });
      } else {
        response = await api.post(`/chat/${chatId}/message`, {
          content: messageContent,
          messageType: 'TEXT'
        });
      }
      
      // Add the sent message to state immediately from API response
      if (response?.data?.message) {
        const sentMsg = response.data.message;
        setMessages(prev => {
          // Check if message already exists
          if (prev.some(m => m._id === sentMsg._id)) {
            return prev;
          }
          return [...prev, sentMsg];
        });
        // Mark as processed
        setProcessedMessageIds(prev => new Set([...prev, sentMsg._id.toString()]));
      }
      
      // Stop typing indicator
      if (socketRef.current) {
        socketRef.current.emit('stopTyping', { 
          chatId, 
          userId: user.userId || user._id 
        });
      }
      setInput('');
    } catch (err) {
      alert(err.response?.data?.error || 'Message failed');
    }
    setLoading(false);
    setTimeout(() => { sendingRef.current = false; }, 250);
  };

  // Add emoji to message
  const addEmoji = (emoji) => {
    setInput(prev => prev + emoji);
    setEmojiAnchorEl(null);
  };

  // Helper: Group messages by date
  const groupMessagesByDate = (msgs) => {
    const groups = {};
    msgs.forEach(msg => {
      const date = new Date(msg.createdAt).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
      if (!groups[date]) groups[date] = [];
      groups[date].push(msg);
    });
    return groups;
  };

  const messageGroupsByDate = messages.length > 0 ? groupMessagesByDate(messages) : {};

  return (
    <Paper elevation={0} sx={{ 
      display: 'flex', 
      height: '70vh', 
      bgcolor: '#f5f5f5', 
      borderRadius: 3, 
      boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
      overflow: 'hidden',
      background: 'linear-gradient(135deg, #f5f5f5 0%, #fafafa 100%)'
    }}>
      {/* Guide List - Sidebar (Hidden when viewing specific booking chat) */}
      {!isSpecificBookingChat && (
      <Box sx={{ 
        width: { xs: '100%', sm: 300 }, 
        bgcolor: '#ffffff',
        borderRight: '1px solid rgba(0,0,0,0.06)',
        p: 0, 
        display: 'flex', 
        flexDirection: 'column',
        position: { xs: selectedGuide ? 'absolute' : 'relative', sm: 'relative' },
        zIndex: { xs: selectedGuide ? 0 : 10, sm: 'auto' },
        left: 0,
        top: 0,
        bottom: 0,
        right: { xs: selectedGuide ? '100%' : 'auto', sm: 'auto' }
      }}>
        <Box sx={{ p: 2.5, pb: 0 }}>
          <Typography variant="h5" fontWeight={800} mb={0.5} sx={{ 
            background: 'linear-gradient(135deg, #4F8A8B 0%, #6BA8AC 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontFamily: 'Poppins, sans-serif'
          }}>
            Messages
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
            Chat with guides in real-time
          </Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="Search guides..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#999', fontSize: 20 }} />
                </InputAdornment>
              ),
            }}
            sx={{ 
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2.5,
                bgcolor: '#f8f9fa',
                border: '1px solid #e9ecef',
                '&:hover': { borderColor: '#4F8A8B' },
                '&.Mui-focused': { 
                  borderColor: '#4F8A8B',
                  bgcolor: '#fff',
                  boxShadow: '0 0 0 3px rgba(79,138,139,0.1)'
                }
              },
              '& .MuiOutlinedInput-input::placeholder': { 
                opacity: 0.6 
              }
            }}
          />
        </Box>
        <Box sx={{ flex: 1, overflowY: 'auto', px: 1, pb: 2, '&::-webkit-scrollbar': { width: 6 }, '&::-webkit-scrollbar-track': { bgcolor: '#f0f0f0' }, '&::-webkit-scrollbar-thumb': { bgcolor: '#d0d0d0', borderRadius: 3 } }}>
          {filteredGuides.map((guide) => {
            const isSelected = selectedGuide?.userId === guide.userId;
            const isOnline = guideOnlineStatus[guide.userId];
            return (
              <Box
                key={guide.userId}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  p: 1.2,
                  mb: 0.8,
                  borderRadius: 2,
                  cursor: 'pointer',
                  bgcolor: isSelected ? 'rgba(79,138,139,0.08)' : 'transparent',
                  border: isSelected ? '1px solid rgba(79,138,139,0.2)' : '1px solid transparent',
                  transition: 'all 0.3s ease',
                  '&:hover': { 
                    bgcolor: 'rgba(79,138,139,0.05)',
                    borderColor: 'rgba(79,138,139,0.15)'
                  }
                }}
                onClick={() => setSelectedGuide(guide)}
              >
                <Box sx={{ position: 'relative' }}>
                  <Avatar 
                    src={guide.avatar} 
                    alt={guide.name}
                    sx={{ 
                      width: 48, 
                      height: 48,
                      border: isSelected ? '2px solid #4F8A8B' : '2px solid #e0e0e0',
                      boxShadow: isOnline ? '0 0 12px rgba(76,175,80,0.4)' : 'none',
                      transition: 'all 0.3s'
                    }} 
                  />
                  {isOnline && (
                    <Box sx={{
                      position: 'absolute',
                      bottom: -2,
                      right: -2,
                      width: 14,
                      height: 14,
                      border: '2px solid white',
                      borderRadius: '50%',
                      bgcolor: '#4caf50',
                      animation: 'pulse 2s infinite'
                    }} />
                  )}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography fontWeight={600} fontSize={15} sx={{ color: '#1a1a1a' }}>{guide.name || 'No Name'}</Typography>
                  <Typography fontSize={12} color="text.secondary" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {isOnline ? '🟢 Online' : '🔘 Offline'}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
      )}

      {/* Chat Window */}
      <Box sx={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        bgcolor: '#ffffff',
        borderRadius: 0, 
        p: 0,
        transition: 'all 0.3s',
        width: isSpecificBookingChat ? '100%' : 'auto'
      }}>
        {selectedGuide ? (
          <>
            {/* Chat Header */}
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              p: 2.5, 
              bgcolor: '#ffffff',
              borderBottom: '1px solid rgba(0,0,0,0.06)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ position: 'relative' }}>
                  <Avatar 
                    src={selectedGuide.avatar} 
                    alt={selectedGuide.name}
                    sx={{ width: 48, height: 48, border: '2px solid #4F8A8B' }}
                  />
                  {guideOnlineStatus[selectedGuide.userId] && (
                    <Box sx={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: 12,
                      height: 12,
                      border: '2px solid white',
                      borderRadius: '50%',
                      bgcolor: '#4caf50'
                    }} />
                  )}
                </Box>
                <Box>
                  <Typography fontWeight={700} fontSize={16}>{selectedGuide.name}</Typography>
                  <Typography fontSize={12} color="text.secondary">
                    {guideOnlineStatus[selectedGuide.userId] ? '🟢 Online' : '🔘 Offline'}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {!isSpecificBookingChat && (
                  <Tooltip title="Back to guides">
                    <IconButton 
                      size="small" 
                      onClick={() => setSelectedGuide(null)}
                      sx={{ color: '#999' }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </Tooltip>
                )}
                {isSpecificBookingChat && (
                  <Tooltip title="Close chat">
                    <IconButton 
                      size="small" 
                      sx={{ color: '#999' }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            </Box>

            {/* Chat Status Banner */}
            {chatNotice && (
              <Box sx={{ 
                px: 2.5, 
                py: 1.2,
                bgcolor: chatStatus === 'LOCKED' ? 'rgba(244,67,54,0.08)' : chatStatus === 'POST_TOUR' ? 'rgba(255,193,7,0.08)' : chatStatus === 'CLOSED' ? 'rgba(158,158,158,0.08)' : 'rgba(76,175,80,0.08)',
                borderBottom: `1px solid ${chatStatus === 'LOCKED' ? 'rgba(244,67,54,0.2)' : chatStatus === 'POST_TOUR' ? 'rgba(255,193,7,0.2)' : chatStatus === 'CLOSED' ? 'rgba(158,158,158,0.2)' : 'rgba(76,175,80,0.2)'}`
              }}>
                <Chip 
                  label={chatNotice} 
                  color={chatStatus === 'LOCKED' ? 'error' : chatStatus === 'POST_TOUR' ? 'warning' : chatStatus === 'CLOSED' ? 'default' : 'success'}
                  variant="outlined"
                  size="small"
                  sx={{ fontWeight: 500 }}
                />
              </Box>
            )}

            {/* Messages Container */}
            <Box sx={{ 
              flex: 1, 
              overflowY: 'auto', 
              px: 3, 
              py: 2,
              bgcolor: '#ffffff',
              display: 'flex', 
              flexDirection: 'column',
              gap: 0.5,
              '&::-webkit-scrollbar': { width: 6 },
              '&::-webkit-scrollbar-track': { bgcolor: '#f0f0f0' },
              '&::-webkit-scrollbar-thumb': { bgcolor: '#d0d0d0', borderRadius: 3 }
            }}>
              <style>{`
                @keyframes pulse {
                  0% { box-shadow: 0 0 8px rgba(76,175,80,0.6); }
                  50% { box-shadow: 0 0 12px rgba(76,175,80,0.4); }
                  100% { box-shadow: 0 0 8px rgba(76,175,80,0.6); }
                }
                @keyframes slideIn {
                  from { opacity: 0; transform: translateY(10px); }
                  to { opacity: 1; transform: translateY(0); }
                }
                @keyframes bounce {
                  0%, 80%, 100% { transform: translateY(0); }
                  40% { transform: translateY(-8px); }
                }
              `}</style>
              
              {loading && (
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CircularProgress sx={{ color: '#4F8A8B' }} />
                </Box>
              )}
              
              {error && (
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                  <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>
                  <Button onClick={() => setSelectedGuide(null)} color="primary" variant="outlined">Back</Button>
                </Box>
              )}
              
              {!loading && !error && (
                <>
                  {messages.length === 0 && (
                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                      <Typography color="text.secondary" sx={{ mb: 1 }}>👋</Typography>
                      <Typography color="text.secondary" fontSize={14}>No messages yet</Typography>
                      <Typography color="text.secondary" fontSize={12} sx={{ mt: 0.5 }}>Start a conversation with {selectedGuide.name}!</Typography>
                    </Box>
                  )}
                  
                  {Object.entries(messageGroupsByDate).map(([date, dateMessages]) => (
                    <Box key={date} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                      {/* Date Divider */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 1 }}>
                        <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(0,0,0,0.1)' }} />
                        <Typography fontSize={11} color="text.secondary" sx={{ fontWeight: 500, px: 1 }}>
                          {date}
                        </Typography>
                        <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(0,0,0,0.1)' }} />
                      </Box>
                      
                      {/* Messages for this date */}
                      {dateMessages.map((msg, idx) => {
                        const myUserId = user?.userId || user?._id;
                        const isMe = msg.senderId === myUserId;
                        const showAvatar = idx === 0 || dateMessages[idx - 1]?.senderId !== msg.senderId;
                        
                        return (
                          <Box 
                            key={msg._id || idx} 
                            sx={{ 
                              display: 'flex', 
                              justifyContent: isMe ? 'flex-end' : 'flex-start', 
                              alignItems: 'flex-end', 
                              gap: 1,
                              animation: 'slideIn 0.3s ease-out'
                            }}
                          >
                            {!isMe && (
                              showAvatar ? (
                                <Avatar 
                                  src={selectedGuide?.avatar} 
                                  sx={{ width: 32, height: 32, bgcolor: '#bdbdbd' }}
                                />
                              ) : (
                                <Box sx={{ width: 32 }} />
                              )
                            )}
                            
                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', maxWidth: '60%' }}>
                              <Box sx={{
                                bgcolor: isMe ? '#4F8A8B' : '#f0f0f0',
                                color: isMe ? '#fff' : '#1a1a1a',
                                px: 2,
                                py: 1.2,
                                borderRadius: isMe ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                                boxShadow: isMe ? '0 2px 8px rgba(79,138,139,0.15)' : '0 2px 4px rgba(0,0,0,0.08)',
                                transition: 'all 0.2s',
                                wordBreak: 'break-word'
                              }}>
                                <Typography fontSize={15} sx={{ lineHeight: 1.4 }}>{msg.content}</Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                                  <Typography fontSize={11} sx={{ opacity: 0.7 }}>
                                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                  </Typography>
                                  {isMe && (
                                    readReceipts[msg._id] ? (
                                      <Tooltip title="Read">
                                        <DoneAllIcon sx={{ fontSize: 16, opacity: 0.9 }} />
                                      </Tooltip>
                                    ) : (
                                      <Tooltip title="Sent">
                                        <DoneIcon sx={{ fontSize: 16, opacity: 0.7 }} />
                                      </Tooltip>
                                    )
                                  )}
                                </Box>
                              </Box>
                            </Box>
                            
                            {isMe && (
                              showAvatar ? (
                                <Avatar 
                                  src={user?.avatar} 
                                  sx={{ width: 32, height: 32, bgcolor: '#bdbdbd' }}
                                />
                              ) : (
                                <Box sx={{ width: 32 }} />
                              )
                            )}
                          </Box>
                        );
                      })}
                    </Box>
                  ))}
                  
                  {/* Typing Indicator */}
                  {Array.from(typingUsers).map(userId => userId !== (user?.userId || user?._id) && (
                    <Box key={`typing-${userId}`} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar src={selectedGuide?.avatar} sx={{ width: 32, height: 32, bgcolor: '#bdbdbd' }} />
                      <Box sx={{
                        bgcolor: '#f0f0f0',
                        px: 2,
                        py: 1,
                        borderRadius: '16px 16px 16px 2px',
                        display: 'flex',
                        gap: 0.8,
                        alignItems: 'center',
                        minHeight: 32
                      }}>
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#999', animation: 'bounce 0.6s infinite' }} />
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#999', animation: 'bounce 0.6s infinite 0.2s' }} />
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#999', animation: 'bounce 0.6s infinite 0.4s' }} />
                      </Box>
                    </Box>
                  ))}
                </>
              )}
              
              <div ref={messagesEndRef} />
            </Box>

            {/* Input Area */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 1.2,
                bgcolor: '#ffffff',
                p: 2,
                borderTop: '1px solid rgba(0,0,0,0.06)',
                boxShadow: '0 -2px 8px rgba(0,0,0,0.04)'
              }}
            >
              <Tooltip title="Add emoji">
                <IconButton
                  size="small"
                  onClick={(e) => setEmojiAnchorEl(e.currentTarget)}
                  sx={{ color: '#999' }}
                >
                  <EmojiEmotionsIcon />
                </IconButton>
              </Tooltip>

              <Popover
                open={Boolean(emojiAnchorEl)}
                anchorEl={emojiAnchorEl}
                onClose={() => setEmojiAnchorEl(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
                transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              >
                <Box sx={{ p: 1.5, bgcolor: '#fff' }}>
                  <Grid container spacing={0.5} sx={{ width: 250 }}>
                    {EMOJI_SET.map((emoji) => (
                      <Grid item xs={3} key={emoji}>
                        <Box
                          onClick={() => addEmoji(emoji)}
                          sx={{
                            fontSize: 24,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            p: 0.8,
                            borderRadius: 1,
                            transition: 'all 0.2s',
                            '&:hover': { bgcolor: '#f0f0f0', transform: 'scale(1.2)' }
                          }}
                        >
                          {emoji}
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              </Popover>

              <TextField
                fullWidth
                placeholder="Type your message..."
                value={input}
                onChange={handleInputChange}
                variant="outlined"
                size="small"
                multiline
                maxRows={4}
                disabled={isInputDisabled || loading || !!error}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2.5,
                    bgcolor: '#f8f9fa',
                    border: '1px solid #e9ecef',
                    '&:hover': { borderColor: '#4F8A8B' },
                    '&.Mui-focused': {
                      bgcolor: '#fff',
                      borderColor: '#4F8A8B',
                      boxShadow: '0 0 0 3px rgba(79,138,139,0.1)'
                    }
                  },
                  '& .MuiOutlinedInput-input': {
                    fontSize: 15,
                    '&::placeholder': { opacity: 0.6 }
                  }
                }}
              />

              <Tooltip title={input.trim() ? "Send" : "Type a message"}>
                <span>
                  <Button
                    variant="contained"
                    color="success"
                    sx={{
                      minWidth: 48,
                      minHeight: 48,
                      borderRadius: 2.5,
                      fontWeight: 700,
                      fontSize: 15,
                      boxShadow: 'none',
                      textTransform: 'none',
                      background: 'linear-gradient(135deg, #4F8A8B 0%, #6BA8AC 100%)',
                      transition: 'all 0.3s',
                      '&:hover': { boxShadow: '0 4px 12px rgba(79,138,139,0.3)' },
                      '&:disabled': { opacity: 0.5 }
                    }}
                    onClick={handleSend}
                    disabled={!input.trim() || isInputDisabled || loading || !!error}
                  >
                    <SendOutlinedIcon />
                  </Button>
                </span>
              </Tooltip>
            </Box>
          </>
        ) : (
          <Box sx={{ 
            flex: 1, 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center',
            bgcolor: '#ffffff'
          }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>👋</Typography>
            <Typography color="text.secondary">Select a guide to start chatting</Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
}
