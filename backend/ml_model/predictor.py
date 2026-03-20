"""
ShieldWage - ML Risk Predictor
Loads trained model and makes predictions.
"""

import pickle
import numpy as np
import os

MODEL_DIR = os.path.dirname(os.path.abspath(__file__))

_model = None
_scaler = None
_city_encoder = None

CITY_RISK_DEFAULT = {
    'mumbai': 0.75, 'chennai': 0.70, 'kolkata': 0.68, 'pune': 0.60,
    'hyderabad': 0.55, 'delhi': 0.45, 'bangalore': 0.50,
    'ahmedabad': 0.40, 'jaipur': 0.35, 'surat': 0.65,
}

# Premium calculation constants
BASE_PREMIUM = 29.0  # ₹ per week
RISK_MULTIPLIERS = {'low': 1.0, 'medium': 1.7, 'high': 2.8}


def _load_models():
    global _model, _scaler, _city_encoder
    model_path = os.path.join(MODEL_DIR, 'model.pkl')
    if not os.path.exists(model_path):
        # Auto-train if model not found
        from ml_model.train import train_and_save
        _model, _scaler, _city_encoder = train_and_save()
    else:
        with open(os.path.join(MODEL_DIR, 'model.pkl'), 'rb') as f:
            _model = pickle.load(f)
        with open(os.path.join(MODEL_DIR, 'scaler.pkl'), 'rb') as f:
            _scaler = pickle.load(f)
        with open(os.path.join(MODEL_DIR, 'city_encoder.pkl'), 'rb') as f:
            _city_encoder = pickle.load(f)


def predict_risk(data: dict) -> dict:
    """
    Predict risk level and weekly premium.

    Args:
        data: {daily_income, working_hours, city, experience_years, weather_risk_prob}

    Returns:
        {risk_level, risk_score_raw, weekly_premium, breakdown}
    """
    _load_models()

    city = data.get('city', 'hyderabad').lower().strip()
    daily_income = float(data.get('daily_income', 600))
    working_hours = float(data.get('working_hours', 8))
    experience_years = float(data.get('experience_years', 1))
    weather_prob = float(data.get('weather_risk_prob', CITY_RISK_DEFAULT.get(city, 0.5)))

    # Encode city
    try:
        city_enc = _city_encoder.transform([city])[0]
    except Exception:
        city_enc = 5  # default

    import pandas as pd
    features = pd.DataFrame([[daily_income, working_hours, experience_years, weather_prob, city_enc]],
                            columns=['daily_income', 'working_hours', 'experience_years', 'weather_prob', 'city_encoded'])
    features_scaled = _scaler.transform(features)

    label_idx = int(_model.predict(features_scaled)[0])
    proba = _model.predict_proba(features_scaled)[0]
    risk_score_raw = float(proba[label_idx])

    label_map = {0: 'low', 1: 'medium', 2: 'high'}
    risk_level = label_map[label_idx]

    # Premium calculation
    base = BASE_PREMIUM
    multiplier = RISK_MULTIPLIERS[risk_level]
    income_adj = min(daily_income / 500, 2.5) * 5
    premium = round(base * multiplier + income_adj, 2)

    return {
        'risk_level': risk_level,
        'risk_score_raw': round(risk_score_raw, 3),
        'weekly_premium': premium,
        'breakdown': {
            'base_premium': base,
            'risk_multiplier': multiplier,
            'income_adjustment': round(income_adj, 2),
            'final_premium': premium,
        }
    }
