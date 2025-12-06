# backend/models/chatbot.py
from datetime import datetime
from database.db import db

class ChatbotQuestion(db.Model):
    __tablename__ = 'chatbot_questions'
    
    question_id = db.Column(db.Integer, primary_key=True)
    question_text = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50))
    
    # Relationship
    answers = db.relationship('ChatbotAnswer', backref='question', lazy=True)
    
    def to_dict(self):
        return {
            'question_id': self.question_id,
            'question_text': self.question_text,
            'category': self.category
        }

class ChatbotAnswer(db.Model):
    __tablename__ = 'chatbot_answers'
    
    answer_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('chatbot_questions.question_id'), nullable=False)
    answer_text = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'answer_id': self.answer_id,
            'user_id': self.user_id,
            'question_id': self.question_id,
            'answer_text': self.answer_text,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class PersonalityType(db.Model):
    __tablename__ = 'personality_types'
    
    personality_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.user_id'), nullable=False)
    mbti_type = db.Column(db.String(4))
    introversion = db.Column(db.Integer)  # 0-100 score
    thinking = db.Column(db.Integer)      # 0-100 score
    intuition = db.Column(db.Integer)     # 0-100 score
    judging = db.Column(db.Integer)       # 0-100 score
    analysis_text = db.Column(db.Text)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'personality_id': self.personality_id,
            'user_id': self.user_id,
            'mbti_type': self.mbti_type,
            'scores': {
                'introversion': self.introversion,
                'thinking': self.thinking,
                'intuition': self.intuition,
                'judging': self.judging
            },
            'analysis_text': self.analysis_text,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }