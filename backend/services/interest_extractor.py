# backend/services/interest_extractor.py
import re
from typing import List
from database.db import db
from models.interest import Interest
from models.user import User

class InterestExtractor:
    """Extract interests from chatbot answers"""
    
    # Common interest keywords by category
    INTEREST_KEYWORDS = {
        'sports': [
            'football', 'soccer', 'basketball', 'tennis', 'swimming', 'running', 
            'cycling', 'gym', 'workout', 'yoga', 'hiking', 'climbing', 'volleyball',
            'badminton', 'boxing', 'martial arts', 'skiing', 'surfing', 'cricket',
            'baseball', 'golf', 'rugby', 'hockey', 'skating', 'diving'
        ],
        'arts': [
            'painting', 'drawing', 'sketching', 'photography', 'music', 'singing',
            'guitar', 'piano', 'violin', 'dancing', 'writing', 'poetry', 'reading',
            'acting', 'theater', 'film', 'cinema', 'sculpture', 'pottery', 'design',
            'architecture', 'calligraphy', 'crafts', 'knitting', 'crochet'
        ],
        'hobbies': [
            'cooking', 'baking', 'gardening', 'gaming', 'video games', 'board games', 
            'chess', 'puzzles', 'travel', 'camping', 'fishing', 'bird watching', 
            'astronomy', 'collecting', 'DIY', 'woodworking', 'model building',
            'magic', 'card games', 'role playing', 'cosplay'
        ],
        'outdoor': [
            'hiking', 'camping', 'fishing', 'birding', 'gardening', 'running',
            'cycling', 'climbing', 'skiing', 'snowboarding', 'surfing', 'kayaking',
            'canoeing', 'sailing', 'horseback riding', 'picnics', 'beach'
        ],
        'indoor': [
            'reading', 'writing', 'drawing', 'painting', 'gaming', 'cooking',
            'baking', 'knitting', 'watching movies', 'listening to music',
            'meditation', 'yoga', 'puzzles', 'chess', 'board games', 'tv shows',
            'anime', 'manga', 'comics'
        ],
        'learning': [
            'learning languages', 'programming', 'coding', 'mathematics', 'science',
            'history', 'philosophy', 'psychology', 'economics', 'politics',
            'photography', 'music theory', 'art history', 'astronomy', 'biology',
            'chemistry', 'physics', 'geography'
        ],
        'lifestyle': [
            'meditation', 'fashion', 'food', 'wine', 'coffee', 'tea', 'cooking',
            'baking', 'travel', 'shopping', 'fitness', 'wellness', 'yoga',
            'self improvement', 'productivity', 'minimalism', 'sustainability'
        ]
    }
    
    @staticmethod
    def extract_interests_from_text(text: str) -> List[str]:
        """Extract interests from a text string"""
        if not text:
            return []
            
        text_lower = text.lower().strip()
        found_interests = set()
        
        # Check each keyword category
        for category, keywords in InterestExtractor.INTEREST_KEYWORDS.items():
            for keyword in keywords:
                # Use word boundaries to avoid partial matches
                pattern = r'\b' + re.escape(keyword) + r'\b'
                if re.search(pattern, text_lower):
                    found_interests.add(keyword)
        
        # Also look for common patterns
        patterns = [
            r'i (?:really )?like (?:to )?(.+?)(?:\.|,| and| or|$)',
            r'i enjoy (?:doing )?(.+?)(?:\.|,| and| or|$)',
            r'i love (?:to )?(.+?)(?:\.|,| and| or|$)',
            r'my hobby is (.+?)(?:\.|,| and| or|$)',
            r'i\'m into (.+?)(?:\.|,| and| or|$)',
            r'i\'m passionate about (.+?)(?:\.|,| and| or|$)',
            r'i (?:often|usually) (.+?)(?:\.|,| and| or|$)'
        ]
        
        for pattern in patterns:
            matches = re.findall(pattern, text_lower)
            for match in matches:
                # Clean up the match
                interest = match.strip()
                # Remove common filler words
                filler_words = ['going', 'doing', 'playing', 'watching', 'listening to', 'like to']
                for filler in filler_words:
                    if interest.startswith(filler + ' '):
                        interest = interest[len(filler)+1:].strip()
                
                # Check if it's a valid single-word interest
                if interest and len(interest) > 2 and ' ' not in interest:
                    # Check if it matches any of our keywords
                    for category, keywords in InterestExtractor.INTEREST_KEYWORDS.items():
                        if interest in keywords:
                            found_interests.add(interest)
                            break
        
        return list(found_interests)
    
    @staticmethod
    def save_interests_for_user(user_id: int, answer_text: str) -> List[str]:
        """Extract and save interests from an answer for a user"""
        try:
            # Extract interests from the answer
            extracted_interests = InterestExtractor.extract_interests_from_text(answer_text)
            
            if not extracted_interests:
                return []
            
            user = User.query.get(user_id)
            if not user:
                return []
            
            saved_interests = []
            
            for interest_name in extracted_interests:
                # Capitalize first letter
                interest_name = interest_name.capitalize()
                
                # Find or create the interest
                interest = Interest.query.filter_by(name=interest_name).first()
                if not interest:
                    interest = Interest(name=interest_name)
                    db.session.add(interest)
                    db.session.flush()  # Get the ID
                
                # Check if user already has this interest
                if interest not in user.interests:
                    user.interests.append(interest)
                    saved_interests.append(interest_name)
            
            db.session.commit()
            return saved_interests
            
        except Exception as e:
            db.session.rollback()
            print(f"Error saving interests: {e}")
            return []
    
    @staticmethod
    def extract_from_all_user_answers(user_id: int) -> List[str]:
        """Extract interests from all user's answers"""
        from models.chatbot import ChatbotAnswer
        
        user_answers = ChatbotAnswer.query.filter_by(user_id=user_id).all()
        all_interests = set()
        
        for answer in user_answers:
            if answer.answer_text:
                interests = InterestExtractor.extract_interests_from_text(answer.answer_text)
                all_interests.update(interests)
        
        # Save all found interests
        saved = []
        user = User.query.get(user_id)
        if user:
            for interest_name in all_interests:
                interest_name = interest_name.capitalize()
                interest = Interest.query.filter_by(name=interest_name).first()
                if not interest:
                    interest = Interest(name=interest_name)
                    db.session.add(interest)
                    db.session.flush()
                
                if interest not in user.interests:
                    user.interests.append(interest)
                    saved.append(interest_name)
            
            db.session.commit()
        
        return saved