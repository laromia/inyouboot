# backend/app.py - UPDATED WITH BETTER CONFIG
from flask import Flask, jsonify
from flask_cors import CORS
from flask_bcrypt import Bcrypt
from controllers.chatbot_controller import chatbot_bp
from controllers.auth_controller import auth_bp
from flask_jwt_extended import JWTManager
import os
from dotenv import load_dotenv
from database.db import db

load_dotenv()

# ================== CREATE APP FIRST ==================
app = Flask(__name__)

# ================== APP CONFIG ==================
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'fallback-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'mysql+pymysql://root:@localhost/inyoudata')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# JWT CONFIGURATION - CRITICAL
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'fallback-jwt-secret-key')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = 86400  # 24 hours in seconds
app.config['JWT_TOKEN_LOCATION'] = ['headers']
app.config['JWT_HEADER_NAME'] = 'Authorization'
app.config['JWT_HEADER_TYPE'] = 'Bearer'
app.config['JWT_ALGORITHM'] = 'HS256'

# ================== INITIALIZE EXTENSIONS WITH APP ==================
db.init_app(app)
bcrypt = Bcrypt(app)
jwt = JWTManager(app)

# ================== CORS ==================
CORS(app, supports_credentials=True, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
        "expose_headers": ["Authorization"],
        "supports_credentials": True
    }
})

# ================== REGISTER BLUEPRINTS ==================
app.register_blueprint(chatbot_bp, url_prefix="/api/chatbot")
app.register_blueprint(auth_bp, url_prefix="/api/auth")

# ================== IMPORT MODELS AFTER DB INIT ==================
with app.app_context():
    from models.user import User
    from models.chatbot import ChatbotQuestion, ChatbotAnswer, PersonalityType
    from models.interest import Interest

# ================== BASIC ROUTES ==================
@app.route('/')
def home():
    return jsonify({"message": "InYou API is running"})

@app.route('/api/health')
def health():
    return jsonify({"status": "healthy"})

# ================== JWT ERROR HANDLERS ==================
@jwt.unauthorized_loader
def handle_missing_token(err_str):
    print(f"DEBUG: Missing token - {err_str}")
    return jsonify({
        "error": "Missing or invalid JWT", 
        "msg": "Authorization header missing or invalid"
    }), 401

@jwt.invalid_token_loader
def handle_invalid_token(err_str):
    print(f"DEBUG: Invalid token - {err_str}")
    return jsonify({
        "error": "Invalid JWT", 
        "msg": "Token is invalid or malformed"
    }), 401

@jwt.expired_token_loader
def handle_expired_token(jwt_header, jwt_payload):
    print(f"DEBUG: Expired token")
    return jsonify({
        "error": "JWT expired",
        "msg": "Token has expired, please login again"
    }), 401

# ================== CREATE TABLES ==================
with app.app_context():
    db.create_all()
    print("=" * 50)
    print("Database initialized")
    print(f"JWT Secret Key: {'Set' if app.config['JWT_SECRET_KEY'] else 'Not set'}")
    print(f"JWT Secret Key length: {len(app.config['JWT_SECRET_KEY']) if app.config['JWT_SECRET_KEY'] else 0}")
    print("=" * 50)

# ================== MAIN ==================
if __name__ == '__main__':
    app.run(debug=True, port=5000, host='0.0.0.0')