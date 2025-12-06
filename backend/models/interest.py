# backend/models/interest.py
from database.db import db

class Interest(db.Model):
    __tablename__ = 'interests'
    
    interest_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    
    def to_dict(self):
        return {
            'interest_id': self.interest_id,
            'name': self.name
        }

# Association table for many-to-many relationship
user_interests = db.Table('user_interests',
    db.Column('user_interest_id', db.Integer, primary_key=True),
    db.Column('user_id', db.Integer, db.ForeignKey('users.user_id', ondelete='CASCADE')),
    db.Column('interest_id', db.Integer, db.ForeignKey('interests.interest_id', ondelete='CASCADE'))
)