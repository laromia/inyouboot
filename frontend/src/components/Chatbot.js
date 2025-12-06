// frontend/src/components/Chatbot.js - FULL UPDATED VERSION
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Container, Box, Typography, TextField, Button,
  Paper, Avatar, CircularProgress, IconButton,
  LinearProgress, Chip
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import PsychologyIcon from '@mui/icons-material/Psychology';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Grid from '@mui/material/Grid';

// Helper function to generate truly unique IDs
const generateUniqueId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

const Chatbot = () => {
  const [messages, setMessages] = useState(() => [
    {
      id: generateUniqueId(),
      text: "Hello! I'm your AI personality analyzer. I'll ask you questions to understand your personality better. Are you ready to start?",
      sender: 'bot',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [currentQuestionId, setCurrentQuestionId] = useState(null);
  const [personalityResult, setPersonalityResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  // Track last analysis to prevent duplicates
  const lastAnalysisRef = useRef({ count: 0, time: 0 });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadPersonalityAnalysis = useCallback(async () => {
    try {
      const response = await api.get('/chatbot/personality');
      if (response.data.has_analysis) {
        setPersonalityResult(response.data.personality);
      }
    } catch (err) {
      console.log('No previous analysis found');
    }
  }, []);

  const checkCompletion = useCallback(async () => {
    try {
      const response = await api.get('/chatbot/check-completion');
      if (response.data.is_complete) {
        setIsCompleted(true);
        setTimeout(() => {
          navigate('/profile');
        }, 1000);
      }
    } catch (err) {
      console.log('Completion check failed:', err);
    }
  }, [navigate]);

  useEffect(() => {
    loadPersonalityAnalysis();
    checkCompletion();
  }, [loadPersonalityAnalysis, checkCompletion]);

  const saveAnswerToDatabase = async (questionId, answerText) => {
    try {
      if (questionId && questionId !== 999 && questionId !== 0) {
        await api.post('/chatbot/answer', {
          question_id: questionId,
          answer_text: answerText
        });
      }
    } catch (err) {
      console.error('Failed to save answer:', err.response?.data || err.message);
    }
  };

  const getNextQuestion = async () => {
    try {
      const response = await api.get('/chatbot/next-question');
      if (response.data.completed) {
        return {
          question_id: 0,
          question_text: "🎉 You've answered all questions! I'm analyzing your personality now...",
          category: 'completion'
        };
      }
      return response.data.question;
    } catch (err) {
      console.error('Failed to get next question:', err);
      return {
        question_id: 999,
        question_text: "Tell me more about yourself.",
        category: 'fallback'
      };
    }
  };

  const analyzeConversation = async () => {
    if (isAnalyzing) return;
    
    const currentTime = Date.now();
    const timeSinceLastAnalysis = currentTime - lastAnalysisRef.current.time;
    
    if (timeSinceLastAnalysis < 10000) return; // 10 sec debounce
    
    try {
      setIsAnalyzing(true);
      const response = await api.post('/chatbot/analyze', {});
      if (response.data.suggested_mbti) {
        lastAnalysisRef.current = {
          count: messages.length,
          time: currentTime
        };
        setPersonalityResult({
          mbti_type: response.data.suggested_mbti,
          confidence: response.data.confidence || 0
        });
        if (response.data.confidence > 50) {
          const analysisMessage = {
            id: generateUniqueId(),
            text: `Based on your responses so far, you might be an ${response.data.suggested_mbti} personality type. Let's continue to refine this!`,
            sender: 'bot',
            timestamp: new Date()
          };
          setMessages(prev => [...prev, analysisMessage]);
        }
      }
    } catch (err) {
      console.error('Failed to analyze:', err.response?.data || err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCompletionAndRedirect = async () => {
    try {
      const analysisResponse = await api.post('/chatbot/analyze', {});
      const completionMessage = {
        id: generateUniqueId(),
        text: "🎉 Excellent! I've analyzed your personality based on all your responses. Let me show you your profile!",
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, completionMessage]);
      setAnalysisProgress(100);
      if (analysisResponse.data.suggested_mbti) {
        setPersonalityResult({
          mbti_type: analysisResponse.data.suggested_mbti,
          confidence: analysisResponse.data.confidence || 90
        });
      }
      setTimeout(() => navigate('/profile'), 3000);
    } catch (err) {
      console.error('Error in completion analysis:', err);
      setTimeout(() => navigate('/profile'), 2000);
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || loading || isCompleted) return;

    const userMessage = {
      id: generateUniqueId(),
      text: inputText,
      sender: 'user',
      timestamp: new Date()
    };

    await saveAnswerToDatabase(currentQuestionId, inputText);
    
    setInputText('');
    setLoading(true);
    setAnalysisProgress(prev => Math.min(prev + 8, 100));
    setMessages(prev => [...prev, userMessage]);

    setTimeout(async () => {
      try {
        const nextQuestion = await getNextQuestion();
        if (nextQuestion.category === 'completion' || nextQuestion.question_id === 0) {
          const botMessage = {
            id: generateUniqueId(),
            text: nextQuestion.question_text,
            sender: 'bot',
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          setIsCompleted(true);
          await handleCompletionAndRedirect();
          return;
        }
        const botMessage = {
          id: generateUniqueId(),
          text: nextQuestion.question_text,
          sender: 'bot',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        setCurrentQuestionId(nextQuestion.question_id);

        const currentMessageCount = messages.length + 2;
        const shouldAnalyze = currentMessageCount >= 4 && currentMessageCount % 3 === 0;
        if (shouldAnalyze && lastAnalysisRef.current.count < currentMessageCount) {
          await analyzeConversation();
        }
      } catch (err) {
        console.error('Error in chatbot flow:', err);
        const fallbackMessage = {
          id: generateUniqueId(),
          text: "That's interesting! What else would you like to share about yourself?",
          sender: 'bot',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, fallbackMessage]);
        setCurrentQuestionId(999);
      } finally {
        setLoading(false);
      }
    }, 1000);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !loading && !isCompleted) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  const handleSkipQuestion = () => {
    if (loading || isCompleted) return;
    const skipMessage = {
      id: generateUniqueId(),
      text: "Let's move to the next question.",
      sender: 'bot',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, skipMessage]);
    setTimeout(async () => {
      setLoading(true);
      try {
        const nextQuestion = await getNextQuestion();
        if (nextQuestion.category === 'completion' || nextQuestion.question_id === 0) {
          const botMessage = {
            id: generateUniqueId(),
            text: nextQuestion.question_text,
            sender: 'bot',
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          setIsCompleted(true);
          await handleCompletionAndRedirect();
          return;
        }
        const botMessage = {
          id: generateUniqueId(),
          text: nextQuestion.question_text,
          sender: 'bot',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        setCurrentQuestionId(nextQuestion.question_id);
      } catch (err) {
        console.error('Error getting next question:', err);
      } finally {
        setLoading(false);
      }
    }, 500);
  };

  const getAnalysisStage = () => {
    if (isCompleted) return "Analysis Complete!";
    if (analysisProgress < 25) return "Getting to know you...";
    if (analysisProgress < 50) return "Learning about your preferences...";
    if (analysisProgress < 75) return "Analyzing patterns...";
    if (analysisProgress < 90) return "Building personality profile...";
    return "Finalizing analysis...";
  };

  const userMessageCount = messages.filter(m => m.sender === 'user').length;

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton onClick={handleBack} sx={{ mr: 2 }}>
            <ArrowBackIcon />
          </IconButton>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
              <PsychologyIcon />
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                AI Personality Analyzer
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {getAnalysisStage()}
              </Typography>
            </Box>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {personalityResult && (
            <Chip
              label={`MBTI: ${personalityResult.mbti_type || 'Analyzing...'}`}
              color={isCompleted ? "success" : "primary"}
              size="small"
            />
          )}
          {!isCompleted && (
            <Button
              size="small"
              variant="outlined"
              onClick={handleSkipQuestion}
              disabled={loading}
            >
              Skip Question
            </Button>
          )}
        </Box>
      </Box>

      {/* Progress Bar */}
      <Box sx={{ mb: 3 }}>
        <LinearProgress
          variant="determinate"
          value={analysisProgress}
          sx={{ height: 8, borderRadius: 4 }}
        />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Analysis Progress: {analysisProgress}%
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {userMessageCount} responses given
          </Typography>
        </Box>
      </Box>

      {/* Chat Container */}
      <Paper
        elevation={3}
        sx={{
          height: '60vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 2,
          overflow: 'hidden'
        }}
      >
        {/* Messages Area */}
        <Box sx={{
          flex: 1,
          overflowY: 'auto',
          p: 3,
          bgcolor: '#fafafa',
          '&::-webkit-scrollbar': { width: '8px' },
          '&::-webkit-scrollbar-track': { background: '#f1f1f1' },
          '&::-webkit-scrollbar-thumb': { background: '#888', borderRadius: '4px' }
        }}>
          {messages.map((message) => (
            <Box
              key={message.id}
              sx={{
                display: 'flex',
                mb: 2,
                justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: message.sender === 'user' ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                  maxWidth: '80%'
                }}
              >
                <Avatar sx={{
                  bgcolor: message.sender === 'user' ? 'secondary.main' : 'primary.main',
                  width: 32,
                  height: 32,
                  mr: message.sender === 'bot' ? 1 : 0,
                  ml: message.sender === 'user' ? 1 : 0
                }}>
                  {message.sender === 'user' ? <PersonIcon /> : <SmartToyIcon />}
                </Avatar>

                <Paper
                  elevation={1}
                  sx={{
                    p: 2,
                    bgcolor: message.sender === 'user' ? 'primary.main' : 'white',
                    color: message.sender === 'user' ? 'white' : 'text.primary',
                    borderRadius: 2,
                    maxWidth: '100%',
                    wordWrap: 'break-word',
                    border: message.sender === 'user' ? 'none' : '1px solid #e0e0e0'
                  }}
                >
                  <Typography variant="body1">{message.text}</Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      mt: 0.5,
                      opacity: 0.7,
                      color: message.sender === 'user' ? 'rgba(255,255,255,0.7)' : 'text.secondary',
                      textAlign: message.sender === 'user' ? 'right' : 'left'
                    }}
                  >
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Typography>
                </Paper>
              </Box>
            </Box>
          ))}

          {loading && !isCompleted && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 1 }}>
                  <SmartToyIcon />
                </Avatar>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CircularProgress size={20} sx={{ mr: 1 }} />
                  <Typography variant="caption" color="text.secondary">
                    Thinking...
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}

          {isCompleted && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Avatar sx={{ bgcolor: 'success.main', mr: 1 }}>
                  <PsychologyIcon />
                </Avatar>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CircularProgress size={20} sx={{ mr: 1, color: 'success.main' }} />
                  <Typography variant="caption" color="success.main" sx={{ fontWeight: 'bold' }}>
                    Redirecting to your profile...
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}

          <div ref={messagesEndRef} />
        </Box>

        {/* Input Area */}
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider', bgcolor: 'white' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder={isCompleted ? "Analysis complete! Redirecting to profile..." : "Type your response here... (Press Enter to send)"}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              multiline
              maxRows={3}
              sx={{ mr: 1 }}
              disabled={loading || isCompleted}
              size="small"
            />
            <Button
              variant="contained"
              onClick={handleSendMessage}
              disabled={!inputText.trim() || loading || isCompleted}
              sx={{ minWidth: 56, height: 40, borderRadius: 1 }}
            >
              <SendIcon />
            </Button>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              {isCompleted ? "✓ All questions answered!" : "Press Enter to send • Shift + Enter for new line"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {inputText.length}/500 characters
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Tips & Stats */}
      <Box sx={{ mt: 3 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={8}>
            <Box sx={{ p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 1 }}>
                {isCompleted ? "🎉 Analysis Complete!" : "💡 Tips for better analysis:"}
              </Typography>
              <Typography variant="caption">
                {isCompleted ? (
                  "Your personality profile is ready! You'll be redirected to see your results."
                ) : (
                  <>
                    • Be honest and detailed in your responses<br/>
                    • Try not to skip too many questions<br/>
                    • Your profile improves with more responses
                  </>
                )}
              </Typography>
            </Box>
          </Grid>
          {personalityResult && (
            <Grid item xs={12} md={4}>
              <Box sx={{ p: 2, bgcolor: 'success.light', borderRadius: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 1 }}>
                  Current MBTI Type
                </Typography>
                <Typography variant="h6">{personalityResult.mbti_type}</Typography>
                <Typography variant="caption">
                  Confidence: {personalityResult.confidence || 0}%
                </Typography>
              </Box>
            </Grid>
          )}
        </Grid>
      </Box>
    </Container>
  );
};

export default Chatbot;
