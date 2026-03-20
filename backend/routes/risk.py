"""
ShieldWage - Risk Profiling Routes
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from models import User

risk_bp = Blueprint('risk', __name__)


@risk_bp.route('/predict', methods=['POST'])
@jwt_required()
def predict():
    """Predict risk score and premium for a delivery partner."""
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json() or {}

    # Use provided data or fall back to user profile
    payload = {
        'daily_income': float(data.get('daily_income', user.daily_income)),
        'working_hours': float(data.get('working_hours', user.working_hours)),
        'city': data.get('city', user.city),
        'experience_years': float(data.get('experience_years', user.experience_years)),
        'weather_risk_prob': float(data.get('weather_risk_prob', 0.5)),
    }

    try:
        from ml_model.predictor import predict_risk
        result = predict_risk(payload)
    except Exception as e:
        return jsonify({'error': f'Prediction failed: {str(e)}'}), 500

    # Update user profile
    user.risk_score = result['risk_level']
    user.weekly_premium = result['weekly_premium']
    db.session.commit()

    return jsonify({
        'risk_level': result['risk_level'],
        'risk_score_raw': result['risk_score_raw'],
        'weekly_premium': result['weekly_premium'],
        'breakdown': result['breakdown'],
    }), 200


@risk_bp.route('/summary', methods=['GET'])
@jwt_required()
def summary():
    """Get user's current risk summary."""
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    return jsonify({
        'risk_level': user.risk_score,
        'weekly_premium': user.weekly_premium,
        'coverage_active': user.coverage_active,
    }), 200
