"""
ShieldWage - Profile Routes
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User
from app import db

profile_bp = Blueprint('profile', __name__)


@profile_bp.route('/', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    return jsonify({'user': user.to_dict()}), 200


@profile_bp.route('/update', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    updatable = ['full_name', 'city', 'delivery_platform', 'daily_income',
                 'working_hours', 'experience_years', 'vehicle_type']
    for field in updatable:
        if field in data:
            setattr(user, field, data[field])

    db.session.commit()
    return jsonify({'message': 'Profile updated', 'user': user.to_dict()}), 200


@profile_bp.route('/bank', methods=['PUT'])
@jwt_required()
def update_bank():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    user.bank_account = data.get('bank_account', user.bank_account)
    user.bank_ifsc = data.get('bank_ifsc', user.bank_ifsc)
    user.bank_name = data.get('bank_name', user.bank_name)
    db.session.commit()
    return jsonify({'message': 'Bank details updated'}), 200


@profile_bp.route('/coverage', methods=['PUT'])
@jwt_required()
def toggle_coverage():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    user.coverage_active = data.get('active', not user.coverage_active)
    db.session.commit()

    status = 'activated' if user.coverage_active else 'paused'
    return jsonify({'message': f'Coverage {status}', 'coverage_active': user.coverage_active}), 200
