"""
ShieldWage - Weather Trigger Routes
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, Claim, Notification
from app import db
import os
import requests
from datetime import datetime

weather_bp = Blueprint('weather', __name__)

WEATHER_API_KEY = os.getenv('WEATHER_API_KEY', '')
WEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5'

# Thresholds for parametric triggers
RAIN_THRESHOLD_MM = 10.0       # mm/h
HEAT_THRESHOLD_CELSIUS = 42.0  # °C
WIND_THRESHOLD_MS = 15.0       # m/s (cyclone/storm)

CITY_COORDS = {
    'mumbai': (19.0760, 72.8777),
    'delhi': (28.7041, 77.1025),
    'bangalore': (12.9716, 77.5946),
    'hyderabad': (17.3850, 78.4867),
    'chennai': (13.0827, 80.2707),
    'pune': (18.5204, 73.8567),
    'kolkata': (22.5726, 88.3639),
    'ahmedabad': (23.0225, 72.5714),
    'jaipur': (26.9124, 75.7873),
    'surat': (21.1702, 72.8311),
}


def get_weather_data(city: str) -> dict:
    """Fetch current weather from OpenWeatherMap."""
    city_lower = city.lower()
    if WEATHER_API_KEY:
        try:
            url = f"{WEATHER_BASE_URL}/weather?q={city},IN&appid={WEATHER_API_KEY}&units=metric"
            resp = requests.get(url, timeout=5)
            if resp.status_code == 200:
                return resp.json()
        except Exception:
            pass

    # Fallback mock data for demo
    coords = CITY_COORDS.get(city_lower, (17.3850, 78.4867))
    return {
        'name': city,
        'main': {'temp': 38.0, 'humidity': 75},
        'weather': [{'main': 'Rain', 'description': 'heavy intensity rain', 'id': 502}],
        'rain': {'1h': 5.2},
        'wind': {'speed': 4.5},
        'coord': {'lat': coords[0], 'lon': coords[1]},
        '_mock': True,
    }


def evaluate_triggers(weather: dict) -> dict:
    """Evaluate if weather conditions trigger a payout."""
    triggers = []
    severity = 'none'

    temp = weather.get('main', {}).get('temp', 0)
    rain_1h = weather.get('rain', {}).get('1h', 0)
    wind_speed = weather.get('wind', {}).get('speed', 0)
    weather_id = weather.get('weather', [{}])[0].get('id', 800)

    # Heavy rain trigger (codes 502-531)
    if rain_1h >= RAIN_THRESHOLD_MM or (500 <= weather_id <= 531 and weather_id >= 502):
        triggers.append('heavy_rain')
        severity = 'high'

    # Extreme heat trigger
    if temp >= HEAT_THRESHOLD_CELSIUS:
        triggers.append('extreme_heat')
        severity = 'high'

    # Storm/cyclone trigger
    if wind_speed >= WIND_THRESHOLD_MS:
        triggers.append('storm')
        severity = 'high'

    # Moderate rain
    if rain_1h >= 5.0 and 'heavy_rain' not in triggers:
        triggers.append('moderate_rain')
        if severity == 'none':
            severity = 'medium'

    return {
        'triggers': triggers,
        'severity': severity,
        'should_payout': severity == 'high',
        'temperature': temp,
        'rain_mm': rain_1h,
        'wind_speed': wind_speed,
    }


@weather_bp.route('/current', methods=['GET'])
@jwt_required()
def current_weather():
    """Get current weather for user's city."""
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    city = request.args.get('city', user.city)

    weather = get_weather_data(city)
    trigger_eval = evaluate_triggers(weather)

    return jsonify({
        'city': city,
        'temperature': weather.get('main', {}).get('temp'),
        'humidity': weather.get('main', {}).get('humidity'),
        'condition': weather.get('weather', [{}])[0].get('main'),
        'description': weather.get('weather', [{}])[0].get('description'),
        'rain_mm': weather.get('rain', {}).get('1h', 0),
        'wind_speed': weather.get('wind', {}).get('speed', 0),
        'triggers': trigger_eval['triggers'],
        'severity': trigger_eval['severity'],
        'should_payout': trigger_eval['should_payout'],
        'is_mock': weather.get('_mock', False),
    }), 200


@weather_bp.route('/check-trigger', methods=['POST'])
@jwt_required()
def check_trigger():
    """Check weather and auto-trigger claim if conditions met."""
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)

    if not user.coverage_active:
        return jsonify({'message': 'Coverage not active', 'triggered': False}), 200

    weather = get_weather_data(user.city)
    trigger_eval = evaluate_triggers(weather)

    if not trigger_eval['should_payout']:
        return jsonify({
            'triggered': False,
            'message': 'No severe weather detected',
            'triggers': trigger_eval['triggers'],
        }), 200

    # Check for duplicate claim today
    from datetime import date
    today = date.today()
    existing = Claim.query.filter_by(user_id=user_id).filter(
        db.func.date(Claim.triggered_at) == today
    ).first()

    if existing:
        return jsonify({'triggered': False, 'message': 'Claim already triggered today'}), 200

    # Calculate payout (up to daily income)
    payout = min(user.daily_income, user.daily_income * 0.8)
    event_label = trigger_eval['triggers'][0] if trigger_eval['triggers'] else 'weather_event'

    claim = Claim(
        user_id=user_id,
        event_type=event_label,
        weather_data={
            'temperature': trigger_eval['temperature'],
            'rain_mm': trigger_eval['rain_mm'],
            'wind_speed': trigger_eval['wind_speed'],
            'triggers': trigger_eval['triggers'],
        },
        payout_amount=payout,
        status='processing',
        city=user.city,
    )
    db.session.add(claim)

    notif = Notification(
        user_id=user_id,
        title='🌧️ Claim Triggered',
        message=f'Due to {event_label.replace("_", " ")} in {user.city}, a payout of ₹{payout:.0f} has been initiated.',
        type='claim',
    )
    db.session.add(notif)
    db.session.commit()

    return jsonify({
        'triggered': True,
        'claim_id': claim.id,
        'payout_amount': payout,
        'event_type': event_label,
        'message': 'Claim automatically triggered',
    }), 201
