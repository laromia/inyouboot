# backend/services/groq_service.py
import os
from groq import Groq
from dotenv import load_dotenv
import json

load_dotenv()

class GroqService:
    def __init__(self):
        self.client = Groq(api_key=os.getenv('GROQ_API_KEY'))
        self.current_model = "llama-3.3-70b-versatile"  # Updated model
        self.personality_system_prompt = """You are a personality analysis assistant. Your goal is to:
        1. Ask open-ended questions to understand the user's personality
        2. Analyze responses for MBTI traits (Introversion/Extraversion, Sensing/Intuition, Thinking/Feeling, Judging/Perceiving)
        3. Provide insights and suggestions based on their personality
        
        Keep questions conversational and natural. Ask one question at a time."""
    
    def analyze_response(self, conversation_history):
        """Analyze conversation for personality traits"""
        prompt = f"""{self.personality_system_prompt}
        
        Based on this conversation, provide a brief personality analysis and suggest an MBTI type.
        
        Conversation:
        {conversation_history}
        
        Format your response as a simple text analysis, no JSON needed."""
        
        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": self.personality_system_prompt},
                    {"role": "user", "content": prompt}
                ],
                model=self.current_model,
                temperature=0.7,
                max_tokens=500
            )
            
            return chat_completion.choices[0].message.content
            
        except Exception as e:
            print(f"Groq API error: {e}")
            return "I'm analyzing your responses. Please continue sharing about yourself."
    
    def generate_next_question(self, conversation_context):
        """Generate next personality question based on context"""
        if not conversation_context:
            return "What do you enjoy doing in your free time?"
        
        prompt = f"""Based on this conversation about personality, what's a good natural next question to ask?
        
        Previous conversation:
        {conversation_context}
        
        Return only the question text, make it conversational."""
        
        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "user", "content": prompt}
                ],
                model=self.current_model,
                temperature=0.7,
                max_tokens=100
            )
            
            return chat_completion.choices[0].message.content.strip()
            
        except Exception as e:
            print(f"Groq API error: {e}")
            # Fallback questions based on conversation length
            fallback_questions = [
                "What do you enjoy doing in your free time?",
                "How do you usually handle stressful situations?",
                "What are your thoughts on teamwork vs working alone?",
                "Do you consider yourself more practical or creative?",
                "How important is having a routine in your life?"
            ]
            import random
            return random.choice(fallback_questions)