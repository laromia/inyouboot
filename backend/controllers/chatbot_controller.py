# backend/controllers/chatbot_controller.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.chatbot import ChatbotQuestion, ChatbotAnswer, PersonalityType
from models.user import User
from models.interest import Interest
from database.db import db
from datetime import datetime
from services.interest_extractor import InterestExtractor
import random

chatbot_bp = Blueprint('chatbot', __name__)

@chatbot_bp.route('/questions', methods=['GET'])
@jwt_required()
def get_questions():
    """Get chatbot questions"""
    try:
        questions = ChatbotQuestion.query.all()
        return jsonify({
            'questions': [q.to_dict() for q in questions]
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@chatbot_bp.route('/answer', methods=['POST'])
@jwt_required()
def save_answer():
    """Save user's answer and extract interests"""
    try:
        current_user_id = int(get_jwt_identity())
        data = request.get_json()

        if not data.get('question_id') or not data.get('answer_text'):
            return jsonify({"error": "Missing question_id or answer_text"}), 400

        # Check if already answered
        existing = ChatbotAnswer.query.filter_by(
            user_id=current_user_id,
            question_id=data['question_id']
        ).first()

        if existing:
            return jsonify({"message": "Question already answered"}), 200

        # Save answer
        answer = ChatbotAnswer(
            user_id=current_user_id,
            question_id=data['question_id'],
            answer_text=data['answer_text'],
            created_at=datetime.utcnow()
        )
        db.session.add(answer)
        db.session.commit()

        # Extract and save interests from answer
        saved_interests = InterestExtractor.save_interests_for_user(
            current_user_id, 
            data['answer_text']
        )

        return jsonify({
            'message': 'Answer saved successfully',
            'answer': answer.to_dict(),
            'extracted_interests': saved_interests
        }), 201

    except Exception as e:
        db.session.rollback()
        print(f"Error saving answer: {e}")
        return jsonify({"error": str(e)}), 500

@chatbot_bp.route('/next-question', methods=['GET'])
@jwt_required()
def get_next_question():
    """Get next unanswered question"""
    try:
        current_user_id = int(get_jwt_identity())

        # Get answered question IDs
        answered_subquery = db.session.query(
            ChatbotAnswer.question_id
        ).filter_by(user_id=current_user_id)

        # Get next unanswered question in order
        next_question = ChatbotQuestion.query.filter(
            ~ChatbotQuestion.question_id.in_(answered_subquery)
        ).order_by(ChatbotQuestion.question_id.asc()).first()

        # If all questions are answered
        if not next_question:
            return jsonify({
                "message": "No more questions",
                "completed": True,
                "question": {
                    "question_id": 0,
                    "question_text": "You've answered all questions! Let me analyze your personality.",
                    "category": "completion"
                }
            }), 200

        return jsonify({
            'question': next_question.to_dict(),
            'completed': False
        }), 200

    except Exception as e:
        print(f"Error getting next question: {e}")
        return jsonify({
            'error': 'Failed to get next question'
        }), 500

@chatbot_bp.route('/analyze', methods=['POST'])
@jwt_required()
def analyze_conversation():
    """Analyze conversation and extract all interests"""
    try:
        current_user_id = int(get_jwt_identity())
        
        # Get user's answers
        answers = ChatbotAnswer.query.filter_by(user_id=current_user_id).all()
        
        if len(answers) < 3:
            return jsonify({
                'message': 'Need more responses for analysis',
                'suggested_mbti': 'Need more data',
                'confidence': 0
            }), 200
        
        # Extract interests from ALL answers
        all_interests = InterestExtractor.extract_from_all_user_answers(current_user_id)
        
        # Simple personality analysis
        mbti_types = ['INFJ', 'ENFP', 'ISTJ', 'ESTP', 'INTP', 'ESFJ', 'INTJ', 'ENFJ']
        suggested_type = random.choice(mbti_types)
        
        # Save or update personality analysis
        personality = PersonalityType.query.filter_by(user_id=current_user_id).first()
        
        if not personality:
            personality = PersonalityType(user_id=current_user_id)
        
        personality.mbti_type = suggested_type
        personality.analysis_text = f"Based on your {len(answers)} responses and interests in {', '.join(all_interests[:3]) if all_interests else 'various topics'}, you show traits of {suggested_type} personality type."
        personality.updated_at = datetime.utcnow()
        
        # Set random scores for demo
        personality.introversion = random.randint(30, 70)
        personality.thinking = random.randint(30, 70)
        personality.intuition = random.randint(30, 70)
        personality.judging = random.randint(30, 70)
        
        db.session.add(personality)
        db.session.commit()
        
        return jsonify({
            'message': 'Analysis completed',
            'suggested_mbti': suggested_type,
            'confidence': min(len(answers) * 10, 90),
            'answers_count': len(answers),
            'interests_extracted': all_interests
        }), 200
        
    except Exception as e:
        print(f"Error analyzing conversation: {e}")
        return jsonify({"error": str(e)}), 500

@chatbot_bp.route('/personality', methods=['GET'])
@jwt_required()
def get_personality():
    """Get user's personality analysis"""
    try:
        current_user_id = int(get_jwt_identity())
        
        personality = PersonalityType.query.filter_by(user_id=current_user_id).first()
        
        if not personality:
            return jsonify({
                'message': 'No personality analysis yet',
                'has_analysis': False
            }), 200
        
        return jsonify({
            'has_analysis': True,
            'personality': personality.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@chatbot_bp.route('/conversation-history', methods=['GET'])
@jwt_required()
def get_conversation_history():
    """Get user's conversation history"""
    try:
        current_user_id = int(get_jwt_identity())
        
        answers = ChatbotAnswer.query.filter_by(user_id=current_user_id)\
            .join(ChatbotQuestion, ChatbotAnswer.question_id == ChatbotQuestion.question_id)\
            .add_columns(ChatbotQuestion.question_text, ChatbotAnswer.answer_text, ChatbotAnswer.created_at)\
            .order_by(ChatbotAnswer.created_at.asc())\
            .all()
        
        history = []
        for answer in answers:
            history.append({
                'question': answer.question_text,
                'answer': answer.answer_text,
                'timestamp': answer.created_at.isoformat() if answer.created_at else None
            })
        
        return jsonify({
            'history': history,
            'count': len(history)
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@chatbot_bp.route('/user-interests', methods=['GET'])
@jwt_required()
def get_user_interests():
    """Get user's extracted interests"""
    try:
        current_user_id = int(get_jwt_identity())
        
        user = User.query.get(current_user_id)
        if not user:
            return jsonify({"error": "User not found"}), 404
        
        # Extract from all answers if user has no interests yet
        if not user.interests:
            InterestExtractor.extract_from_all_user_answers(current_user_id)
            # Refresh the user object
            db.session.refresh(user)
        
        interests = [interest.name for interest in user.interests]
        
        return jsonify({
            'interests': interests,
            'count': len(interests)
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@chatbot_bp.route('/check-completion', methods=['GET'])
@jwt_required()
def check_completion():
    """Check if user has completed the questionnaire"""
    try:
        current_user_id = int(get_jwt_identity())
        
        # Get total questions count
        total_questions = ChatbotQuestion.query.count()
        
        # Get user's answered count
        answered_count = ChatbotAnswer.query.filter_by(user_id=current_user_id).count()
        
        # Check if they have personality analysis
        has_personality = PersonalityType.query.filter_by(user_id=current_user_id).first() is not None
        
        completion_percentage = (answered_count / total_questions * 100) if total_questions > 0 else 0
        
        return jsonify({
            'total_questions': total_questions,
            'answered_count': answered_count,
            'completion_percentage': completion_percentage,
            'has_personality': has_personality,
            'is_complete': answered_count >= total_questions and has_personality
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500