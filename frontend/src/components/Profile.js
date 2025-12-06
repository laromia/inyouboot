// frontend/src/components/Profile.js - FIXED VERSION
import React, { useState, useEffect, useCallback } from 'react';
import {
  Container, Box, Typography, Avatar, Chip,
  Grid, Card, CardContent, Button, List,
  ListItem, ListItemText, ListItemIcon, CircularProgress
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import PsychologyIcon from '@mui/icons-material/Psychology';
import PersonIcon from '@mui/icons-material/Person';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import InterestsIcon from '@mui/icons-material/Interests';
import ChatIcon from '@mui/icons-material/Chat';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [personality, setPersonality] = useState(null);
  const [conversationHistory, setConversationHistory] = useState([]);
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchProfileData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Get user profile
      const profileResponse = await api.get('/auth/profile');
      setUser(profileResponse.data.user);
      
      // Get personality analysis
      try {
        const personalityResponse = await api.get('/chatbot/personality');
        if (personalityResponse.data.has_analysis) {
          setPersonality(personalityResponse.data.personality);
        }
      } catch (err) {
        console.log('No personality analysis yet');
      }
      
      // Get conversation history
      try {
        const historyResponse = await api.get('/chatbot/conversation-history');
        setConversationHistory(historyResponse.data.history);
      } catch (err) {
        console.log('No conversation history yet');
      }
      
      // Get user interests
      try {
        const interestsResponse = await api.get('/chatbot/user-interests');
        setInterests(interestsResponse.data.interests || []);
      } catch (err) {
        console.log('No interests extracted yet');
      }
      
    } catch (err) {
      console.error('Failed to fetch profile data:', err);
      if (err.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData]);

  const handleBack = () => {
    navigate('/dashboard');
  };

  const handleStartNewChat = () => {
    navigate('/chatbot');
  };

  const getPersonalityDescription = (mbtiType) => {
    const descriptions = {
      'INFJ': 'The Advocate - Creative, insightful, and principled.',
      'ENFP': 'The Campaigner - Enthusiastic, creative, and sociable.',
      'ISTJ': 'The Logistician - Practical, fact-minded, and reliable.',
      'ESTP': 'The Entrepreneur - Energetic, perceptive, and dramatic.',
      'INTP': 'The Thinker - Innovative, curious, and logical.',
      'ESFJ': 'The Consul - Caring, social, and popular.',
      'INTJ': 'The Architect - Strategic, logical, and independent.',
      'ENFJ': 'The Protagonist - Charismatic, inspiring, and convincing.'
    };
    return descriptions[mbtiType] || 'A unique personality with distinctive traits.';
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading profile...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Button 
            startIcon={<ArrowBackIcon />} 
            onClick={handleBack}
            sx={{ mr: 2 }}
          >
            Back
          </Button>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
            My Profile
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<ChatIcon />}
          onClick={handleStartNewChat}
        >
          New Chat
        </Button>
      </Box>

      <Grid container spacing={4}>
        {/* Left Column - Basic Info & Personality */}
        <Grid item xs={12} md={4}>
          {/* User Card */}
          <Card sx={{ mb: 3, borderRadius: 2 }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar
                sx={{
                  width: 100,
                  height: 100,
                  mx: 'auto',
                  mb: 2,
                  bgcolor: 'primary.main'
                }}
              >
                <PersonIcon sx={{ fontSize: 50 }} />
              </Avatar>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold' }}>
                {user?.first_name} {user?.last_name}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                @{user?.username}
              </Typography>
              
              <Box sx={{ mt: 2 }}>
                {user?.city && user?.country && (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1 }}>
                    <LocationOnIcon sx={{ mr: 1, fontSize: 18, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {user.city}, {user.country}
                    </Typography>
                  </Box>
                )}
                
                {user?.created_at && (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CalendarTodayIcon sx={{ mr: 1, fontSize: 18, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      Joined {new Date(user.created_at).toLocaleDateString()}
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>

          {/* Personality Card */}
          {personality && (
            <Card sx={{ borderRadius: 2 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <PsychologyIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                    Personality Type
                  </Typography>
                </Box>
                
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Chip
                    label={personality.mbti_type}
                    color="primary"
                    sx={{
                      fontSize: '1.5rem',
                      height: 'auto',
                      py: 1,
                      px: 3,
                      fontWeight: 'bold',
                      mb: 2
                    }}
                  />
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {getPersonalityDescription(personality.mbti_type)}
                  </Typography>
                </Box>

                {/* Personality Scores */}
                {personality.scores && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 'bold' }}>
                      Personality Dimensions:
                    </Typography>
                    <Grid container spacing={1}>
                      {Object.entries(personality.scores).map(([key, value]) => (
                        <Grid item xs={6} key={key}>
                          <Box sx={{ mb: 1 }}>
                            <Typography variant="caption" color="text.secondary">
                              {key.charAt(0).toUpperCase() + key.slice(1)}
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <Box sx={{ flex: 1, mr: 1 }}>
                                <Box sx={{ height: 8, bgcolor: 'grey.200', borderRadius: 4, overflow: 'hidden' }}>
                                  <Box 
                                    sx={{ 
                                      height: '100%', 
                                      bgcolor: 'primary.main',
                                      width: `${value}%`,
                                      borderRadius: 4
                                    }} 
                                  />
                                </Box>
                              </Box>
                              <Typography variant="caption" sx={{ minWidth: 30, textAlign: 'right' }}>
                                {value}%
                              </Typography>
                            </Box>
                          </Box>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Right Column - Interests & Conversation Insights */}
        <Grid item xs={12} md={8}>
          {/* Interests Card */}
          <Card sx={{ mb: 3, borderRadius: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <InterestsIcon sx={{ mr: 2, color: 'secondary.main' }} />
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Interests & Preferences
                </Typography>
              </Box>
              
              {interests.length > 0 ? (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {interests.map((interest, index) => (
                    <Chip
                      key={index}
                      label={interest}
                      variant="outlined"
                      sx={{ borderRadius: 1 }}
                    />
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Complete more conversations to discover your interests.
                </Typography>
              )}
              
              {/* Key Insights */}
              {conversationHistory.length > 0 && (
                <Box sx={{ mt: 4 }}>
                  <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 'bold' }}>
                    Key Insights:
                  </Typography>
                  <List dense>
                    {conversationHistory.slice(0, 3).map((item, index) => (
                      <ListItem key={index} sx={{ px: 0 }}>
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={item.question}
                          secondary={`You: "${item.answer.substring(0, 50)}${item.answer.length > 50 ? '...' : ''}"`}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Conversation Stats */}
          <Card sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold', mb: 3 }}>
                Conversation Statistics
              </Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" color="primary.main" sx={{ fontWeight: 'bold' }}>
                      {conversationHistory.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Questions Answered
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" color="secondary.main" sx={{ fontWeight: 'bold' }}>
                      {personality ? '✓' : '0'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Analysis Complete
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#4caf50' }}>
                      {interests.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Interests Identified
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#ff9800' }} component="div">
                      {personality?.confidence || 0}%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Analysis Confidence
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
              
              {personality?.analysis_text && (
                <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 'bold' }}>
                    Analysis Summary:
                  </Typography>
                  <Typography variant="body2">
                    {personality.analysis_text}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Profile;
