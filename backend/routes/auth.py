"""
ShieldWage - Authentication Routes
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app import db
from models import User
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new delivery partner."""
    data = request.get_json()

    # Validate required fields
    required = ['full_name', 'email', 'phone', 'password', 'city',
                 'delivery_platform', 'daily_income', 'working_hours', 'vehicle_type']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400

    # Check duplicates
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409
    if User.query.filter_by(phone=data['phone']).first():
        return jsonify({'error': 'Phone already registered'}), 409

    # Create user
    user = User(
        full_name=data['full_name'],
        email=data['email'],
        phone=data['phone'],
        city=data['city'],
        delivery_platform=data['delivery_platform'],
        daily_income=float(data['daily_income']),
        working_hours=float(data['working_hours']),
        experience_years=float(data.get('experience_years', 0)),
        vehicle_type=data['vehicle_type'],
    )
    user.set_password(data['password'])

    # Calculate initial risk + premium via ML
    try:
        from ml_model.predictor import predict_risk
        risk_result = predict_risk({
            'daily_income': float(data['daily_income']),
            'working_hours': float(data['working_hours']),
            'city': data['city'],
            'experience_years': float(data.get('experience_years', 0)),
            'weather_risk_prob': 0.5
        })
        user.risk_score = risk_result['risk_level']
        user.weekly_premium = risk_result['weekly_premium']
    except Exception as e:
        user.risk_score = 'medium'
        user.weekly_premium = 49.0

    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    return jsonify({
        'message': 'Registration successful',
        'token': token,
        'user': user.to_dict()
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    """Login with email/phone and password."""
    data = request.get_json()
    identifier = data.get('identifier') or data.get('email') or data.get('phone')
    password = data.get('password')

    if not identifier or not password:
        return jsonify({'error': 'Credentials required'}), 400

    # Find user by email or phone
    user = User.query.filter(
        (User.email == identifier) | (User.phone == identifier)
    ).first()

    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid credentials'}), 401

    token = create_access_token(identity=str(user.id))
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': user.to_dict()
    }), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    """Get current user profile."""
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    return jsonify({'user': user.to_dict()}), 200
