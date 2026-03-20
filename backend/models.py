"""
ShieldWage - Database Models
"""

from app import db
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(15), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    city = db.Column(db.String(50), nullable=False)
    delivery_platform = db.Column(db.String(50), nullable=False)
    daily_income = db.Column(db.Float, nullable=False)
    working_hours = db.Column(db.Float, nullable=False)
    experience_years = db.Column(db.Float, default=0.0)
    vehicle_type = db.Column(db.String(30), nullable=False)

    # Coverage
    coverage_active = db.Column(db.Boolean, default=False)
    risk_score = db.Column(db.String(10), default='medium')
    weekly_premium = db.Column(db.Float, default=0.0)

    # Bank Details
    bank_account = db.Column(db.String(20), nullable=True)
    bank_ifsc = db.Column(db.String(15), nullable=True)
    bank_name = db.Column(db.String(100), nullable=True)

    # Fraud detection
    is_flagged = db.Column(db.Boolean, default=False)
    flag_reason = db.Column(db.String(200), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    claims = db.relationship('Claim', backref='user', lazy=True)
    notifications = db.relationship('Notification', backref='user', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'full_name': self.full_name,
            'email': self.email,
            'phone': self.phone,
            'city': self.city,
            'delivery_platform': self.delivery_platform,
            'daily_income': self.daily_income,
            'working_hours': self.working_hours,
            'experience_years': self.experience_years,
            'vehicle_type': self.vehicle_type,
            'coverage_active': self.coverage_active,
            'risk_score': self.risk_score,
            'weekly_premium': self.weekly_premium,
            'bank_account': self.bank_account,
            'bank_ifsc': self.bank_ifsc,
            'bank_name': self.bank_name,
            'is_flagged': self.is_flagged,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class Claim(db.Model):
    __tablename__ = 'claims'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    event_type = db.Column(db.String(50), nullable=False)  # rain, heat, flood
    weather_data = db.Column(db.JSON, nullable=True)
    payout_amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='processing')  # processing, paid, rejected
    city = db.Column(db.String(50), nullable=False)
    triggered_at = db.Column(db.DateTime, default=datetime.utcnow)
    paid_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'event_type': self.event_type,
            'weather_data': self.weather_data,
            'payout_amount': self.payout_amount,
            'status': self.status,
            'city': self.city,
            'triggered_at': self.triggered_at.isoformat() if self.triggered_at else None,
            'paid_at': self.paid_at.isoformat() if self.paid_at else None,
        }


class Notification(db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(100), nullable=False)
    message = db.Column(db.String(500), nullable=False)
    type = db.Column(db.String(30), nullable=False)  # weather, claim, payment, premium
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'type': self.type,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
