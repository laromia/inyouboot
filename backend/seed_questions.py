# backend/seed_questions.py
from app import app, db
from models.chatbot import ChatbotQuestion

questions = [
    {"text": "How do you usually recharge after a busy day?", "category": "introversion"},
    {"text": "When making decisions, do you rely more on logic or feelings?", "category": "thinking_feeling"},
    {"text": "Do you prefer to focus on details or the big picture?", "category": "sensing_intuition"},
    {"text": "How structured do you like your daily schedule to be?", "category": "judging_perceiving"},
    {"text": "What kind of social situations energize you the most?", "category": "introversion"},
    {"text": "How do you typically handle conflicts or disagreements?", "category": "thinking_feeling"},
]

with app.app_context():
    for q in questions:
        question = ChatbotQuestion(
            question_text=q["text"],
            category=q["category"]
        )
        db.session.add(question)
    
    db.session.commit()
    print(f"Added {len(questions)} initial questions to database")