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
    {"text": "What do you enjoy doing in your free time?", "category": "interests"},
    {"text": "What are your favorite hobbies or activities?", "category": "interests"},
    {"text": "How do you like to spend your weekends?", "category": "lifestyle"},
    {"text": "What kind of music or movies do you enjoy?", "category": "entertainment"}
]

with app.app_context():
    # Clear existing questions (optional)
    # ChatbotQuestion.query.delete()
    
    added = 0
    for q in questions:
        # Check if question already exists
        existing = ChatbotQuestion.query.filter_by(question_text=q["text"]).first()
        if not existing:
            question = ChatbotQuestion(
                question_text=q["text"],
                category=q["category"]
            )
            db.session.add(question)
            added += 1
    
    db.session.commit()
    print(f"✅ Added {added} questions to database")