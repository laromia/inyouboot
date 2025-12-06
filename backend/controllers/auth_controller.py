# backend/controllers/auth_controller.py
from flask import Blueprint, request, jsonify
from models.user import User
from database.db import db
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
import datetime

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Check if user exists
        if User.query.filter_by(email=data['email']).first():
            return jsonify({"error": "Email already registered"}), 400
        if User.query.filter_by(username=data['username']).first():
            return jsonify({"error": "Username already taken"}), 400
        
        # Create new user
        new_user = User(
            username=data['username'],
            email=data['email'],
            first_name=data.get('first_name'),
            last_name=data.get('last_name'),
            gender=data.get('gender'),
            country=data.get('country'),
            city=data.get('city')
        )
        new_user.set_password(data['password'])
        
        db.session.add(new_user)
        db.session.commit()
        
        # Create access token - MAKE SURE IT'S A STRING
        access_token = create_access_token(identity=str(new_user.user_id))
        
        return jsonify({
            "message": "User registered successfully",
            "user": {
                'user_id': new_user.user_id,
                'username': new_user.username,
                'email': new_user.email,
                'first_name': new_user.first_name,
                'last_name': new_user.last_name,
                'country': new_user.country,
                'city': new_user.city
            },
            "access_token": access_token
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@auth_bp.route('/test-jwt', methods=['GET'])
@jwt_required()
def test_jwt():
    current_user_id = get_jwt_identity()
    return jsonify({
        "message": "JWT is working!",
        "user_id": current_user_id,
        "token_type": type(current_user_id).__name__
    }), 200

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        user = User.query.filter_by(email=data['email']).first()
        
        if not user or not user.check_password(data['password']):
            return jsonify({"error": "Invalid email or password"}), 401
        
        # Create access token - MAKE SURE IT'S A STRING
        access_token = create_access_token(identity=str(user.user_id))
        
        return jsonify({
            "message": "Login successful",
            "user": {
                'user_id': user.user_id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'country': user.country,
                'city': user.city
            },
            "access_token": access_token
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    try:
        current_user_id = get_jwt_identity()
        print(f"DEBUG: JWT Identity: {current_user_id}, Type: {type(current_user_id)}")
        
        # Convert to int if it's a string
        if isinstance(current_user_id, str):
            user_id_int = int(current_user_id)
        else:
            user_id_int = current_user_id
            
        user = User.query.get(user_id_int)
        
        if not user:
            return jsonify({"error": "User not found"}), 404
        
        return jsonify({
            "user": {
                'user_id': user.user_id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'country': user.country,
                'city': user.city,
                'created_at': user.created_at.isoformat() if user.created_at else None
            }
        }), 200
        
    except Exception as e:
        print(f"DEBUG: Profile error: {str(e)}")
        return jsonify({"error": str(e)}), 500
    