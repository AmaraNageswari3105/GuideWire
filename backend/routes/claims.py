"""
ShieldWage - Claims Routes
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, Claim, Notification
from app import db
from datetime import datetime, timedelta

claims_bp = Blueprint('claims', __name__)

FRAUD_CLAIM_LIMIT_PER_WEEK = 5


def check_fraud(user_id: int) -> tuple[bool, str]:
    """Detect fraudulent claim patterns."""
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_claims = Claim.query.filter_by(user_id=user_id).filter(
        Claim.triggered_at >= week_ago
    ).count()

    if recent_claims >= FRAUD_CLAIM_LIMIT_PER_WEEK:
        return True, f'Unusual claim frequency: {recent_claims} claims in 7 days'
    return False, ''


@claims_bp.route('/history', methods=['GET'])
@jwt_required()
def history():
    """Get claim history for current user."""
    user_id = int(get_jwt_identity())
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 10))

    claims = Claim.query.filter_by(user_id=user_id)\
        .order_by(Claim.triggered_at.desc())\
        .paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'claims': [c.to_dict() for c in claims.items],
        'total': claims.total,
        'pages': claims.pages,
        'current_page': page,
    }), 200


@claims_bp.route('/trigger', methods=['POST'])
@jwt_required()
def trigger_claim():
    """Manually trigger a claim (admin/test use)."""
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json()

    if not user.coverage_active:
        return jsonify({'error': 'Coverage is not active'}), 400

    # Fraud check
    is_fraud, reason = check_fraud(user_id)
    if is_fraud:
        user.is_flagged = True
        user.flag_reason = reason
        db.session.commit()
        return jsonify({'error': 'Account flagged for suspicious activity', 'reason': reason}), 403

    payout = float(data.get('payout_amount', user.daily_income * 0.8))
    claim = Claim(
        user_id=user_id,
        event_type=data.get('event_type', 'manual'),
        weather_data=data.get('weather_data', {}),
        payout_amount=payout,
        status='processing',
        city=user.city,
    )
    db.session.add(claim)

    notif = Notification(
        user_id=user_id,
        title='📋 Claim Submitted',
        message=f'Your claim of ₹{payout:.0f} is being processed.',
        type='claim',
    )
    db.session.add(notif)
    db.session.commit()

    return jsonify({'message': 'Claim triggered', 'claim': claim.to_dict()}), 201


@claims_bp.route('/<int:claim_id>/status', methods=['GET'])
@jwt_required()
def claim_status(claim_id):
    """Get status of a specific claim."""
    user_id = int(get_jwt_identity())
    claim = Claim.query.filter_by(id=claim_id, user_id=user_id).first_or_404()
    return jsonify({'claim': claim.to_dict()}), 200


@claims_bp.route('/stats', methods=['GET'])
@jwt_required()
def claim_stats():
    """Get claim statistics for user."""
    user_id = int(get_jwt_identity())
    all_claims = Claim.query.filter_by(user_id=user_id).all()

    total_payout = sum(c.payout_amount for c in all_claims if c.status == 'paid')
    processing = sum(1 for c in all_claims if c.status == 'processing')
    paid = sum(1 for c in all_claims if c.status == 'paid')

    return jsonify({
        'total_claims': len(all_claims),
        'paid_claims': paid,
        'processing_claims': processing,
        'total_payout_received': total_payout,
    }), 200
