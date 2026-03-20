"""
ShieldWage - ML Risk Model Training
Trains a scikit-learn model to predict delivery partner risk level and premium.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import pickle
import os

# City weather risk probabilities (historical data-based)
CITY_RISK = {
    'mumbai': 0.75,
    'chennai': 0.70,
    'kolkata': 0.68,
    'pune': 0.60,
    'hyderabad': 0.55,
    'delhi': 0.45,
    'bangalore': 0.50,
    'ahmedabad': 0.40,
    'jaipur': 0.35,
    'surat': 0.65,
}

CITIES = list(CITY_RISK.keys())

np.random.seed(42)
N = 2000


def generate_dataset():
    """Generate synthetic training data for risk profiling."""
    cities = np.random.choice(CITIES, N)
    daily_income = np.random.uniform(300, 1200, N)
    working_hours = np.random.uniform(4, 14, N)
    experience_years = np.random.uniform(0, 8, N)
    weather_prob = np.array([CITY_RISK[c] + np.random.normal(0, 0.05) for c in cities]).clip(0, 1)

    # Risk label logic:
    # High: low income, long hours, high weather, low exp
    # Low: high income, normal hours, low weather, high exp
    risk_score = (
        (1500 - daily_income) / 1500 * 0.3
        + weather_prob * 0.35
        + (working_hours / 14) * 0.2
        + (1 - experience_years / 8) * 0.15
        + np.random.normal(0, 0.03, N)
    ).clip(0, 1)

    labels = np.where(risk_score > 0.65, 2, np.where(risk_score > 0.40, 1, 0))
    # 0=low, 1=medium, 2=high

    city_encoded = LabelEncoder().fit_transform(cities)

    return pd.DataFrame({
        'daily_income': daily_income,
        'working_hours': working_hours,
        'experience_years': experience_years,
        'weather_prob': weather_prob,
        'city_encoded': city_encoded,
        'risk_score_raw': risk_score,
        'label': labels,
    }), cities


def train_and_save():
    df, cities = generate_dataset()

    X = df[['daily_income', 'working_hours', 'experience_years', 'weather_prob', 'city_encoded']]
    y = df['label']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    model.fit(X_train_scaled, y_train)

    y_pred = model.predict(X_test_scaled)
    print("Classification Report:")
    print(classification_report(y_test, y_pred, target_names=['low', 'medium', 'high']))

    # Fit city encoder
    city_encoder = LabelEncoder()
    city_encoder.fit(CITIES)

    model_dir = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(model_dir, 'model.pkl'), 'wb') as f:
        pickle.dump(model, f)
    with open(os.path.join(model_dir, 'scaler.pkl'), 'wb') as f:
        pickle.dump(scaler, f)
    with open(os.path.join(model_dir, 'city_encoder.pkl'), 'wb') as f:
        pickle.dump(city_encoder, f)

    print("\n✅ Model saved successfully.")
    return model, scaler, city_encoder


if __name__ == '__main__':
    train_and_save()
