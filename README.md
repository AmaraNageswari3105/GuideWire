# 🛡️ ShieldWage

> **AI-Powered Parametric Income Protection for Q-Commerce Delivery Partners**

ShieldWage provides **income-loss protection only** — automatic payouts when delivery partners can't work due to severe weather events like heavy rain, extreme heat, or storms. No manual claims. No paperwork.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 JWT Auth | Secure signup/login with bcrypt password hashing |
| 🤖 AI Risk Profiling | Scikit-learn model predicts your risk level & weekly premium |
| 🌧️ Parametric Triggers | OpenWeatherMap integration auto-triggers payouts |
| ⚡ Zero-Touch Claims | Fully automated — no filing needed |
| 🚨 Fraud Detection | Flags abnormal claim patterns automatically |
| 📱 Mobile-First UI | Responsive React app with dark industrial aesthetic |
| 🐳 Docker-Ready | Full containerized stack with one command deploy |

---

## 🧱 Tech Stack

```
Frontend:   React 18 + React Router + Context API + CSS Variables
Backend:    Python Flask + Flask-JWT-Extended + Flask-SQLAlchemy
Database:   PostgreSQL 16
ML:         Scikit-learn (GradientBoosting) + NumPy + Pandas
Weather:    OpenWeatherMap REST API
DevOps:     Docker + docker-compose + Gunicorn + Nginx
```

---

## 🚀 Quick Start (Docker)

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) 24+
- [docker-compose](https://docs.docker.com/compose/) v2+

### 1. Clone & configure

```bash
git clone https://github.com/yourname/shieldwage.git
cd shieldwage

# Create .env from template
cp .env.example .env

# Edit .env — at minimum set:
#   WEATHER_API_KEY=your_key_from_openweathermap.org
#   SECRET_KEY=any_long_random_string
#   JWT_SECRET_KEY=another_long_random_string
nano .env
```

### 2. Build & run

```bash
docker-compose build
docker-compose up -d
```

### 3. Access

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000/api |
| Health Check | http://localhost:5000/api/health |

### Demo credentials
```
Email:    demo@shieldwage.in
Password: demo1234
```

### Stop
```bash
docker-compose down

# Also remove volumes (deletes all data)
docker-compose down -v
```

---

## 📁 Project Structure

```
shieldwage/
├── frontend/                   # React application
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js              # Root + routes
│   │   ├── index.js
│   │   ├── index.css           # Global design system
│   │   ├── context/
│   │   │   └── AuthContext.js  # JWT auth state
│   │   ├── pages/
│   │   │   ├── LoginPage.js
│   │   │   ├── RegisterPage.js # Multi-step signup
│   │   │   ├── DashboardPage.js
│   │   │   ├── CoveragePage.js
│   │   │   ├── ClaimsPage.js
│   │   │   └── ProfilePage.js
│   │   ├── components/
│   │   │   └── BottomNav.js
│   │   └── utils/
│   │       └── api.js          # Axios API client
│   ├── Dockerfile
│   └── nginx.conf
│
├── backend/                    # Flask REST API
│   ├── app.py                  # App factory
│   ├── models.py               # SQLAlchemy models
│   ├── routes/
│   │   ├── auth.py             # POST /auth/register, /auth/login
│   │   ├── risk.py             # POST /risk/predict
│   │   ├── weather.py          # GET /weather/current, POST /weather/check-trigger
│   │   ├── claims.py           # GET /claim/history, POST /claim/trigger
│   │   ├── profile.py          # GET/PUT /profile/*
│   │   └── notifications.py    # GET /notifications/
│   ├── ml_model/
│   │   ├── train.py            # Model training script
│   │   └── predictor.py        # Prediction interface
│   ├── requirements.txt
│   └── Dockerfile
│
├── database/
│   └── init.sql                # PostgreSQL schema + seed data
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 📡 API Reference

### Authentication

```http
POST /api/auth/register
Content-Type: application/json

{
  "full_name": "Rahul Kumar",
  "email": "rahul@example.com",
  "phone": "9876543210",
  "password": "securepass",
  "city": "hyderabad",
  "delivery_platform": "Swiggy",
  "daily_income": 650,
  "working_hours": 9,
  "experience_years": 2,
  "vehicle_type": "Two-Wheeler (Petrol)"
}
```

```http
POST /api/auth/login
{ "identifier": "rahul@example.com", "password": "securepass" }
```

### Risk

```http
POST /api/risk/predict        # Returns risk_level + weekly_premium
Authorization: Bearer <token>
```

### Weather

```http
GET  /api/weather/current?city=hyderabad   # Current conditions
POST /api/weather/check-trigger            # Auto-trigger claim if severe
```

### Claims

```http
GET  /api/claim/history        # Paginated claim history
GET  /api/claim/stats          # Summary stats
POST /api/claim/trigger        # Manual trigger (admin/test)
```

### Profile & Coverage

```http
GET  /api/profile/             # Get full profile
PUT  /api/profile/update       # Update personal/work details
PUT  /api/profile/bank         # Update bank details
PUT  /api/profile/coverage     # { "active": true/false }
```

---

## 🤖 ML Model

The risk profiling model uses a **Gradient Boosting Classifier** trained on synthetic delivery partner data.

**Features:**
- Daily income
- Working hours per day
- Years of experience
- City (encoded — cities with higher historical rainfall score higher)
- Weather risk probability

**Output:**
- Risk level: `low` / `medium` / `high`
- Suggested weekly premium (₹)

**Premium formula:**
```
premium = base(₹29) × risk_multiplier + income_adjustment
```
| Risk | Multiplier |
|------|-----------|
| Low  | 1.0×      |
| Medium | 1.7×   |
| High | 2.8×      |

The model is auto-trained during Docker build if no `model.pkl` exists.

---

## 🌧️ Parametric Trigger Logic

```
IF coverage_active == TRUE
  AND (rain > 10mm/h OR temp > 42°C OR wind > 15m/s)
  AND no claim already triggered today
THEN
  → Auto-create claim
  → payout = min(daily_income, daily_income × 0.8)
  → Send notification
```

---

## 🛡️ Fraud Detection

The system flags accounts with **≥5 claims in 7 days** as suspicious and blocks further claims until reviewed.

---

## ⚠️ Coverage Scope

ShieldWage covers **income loss only**:

✅ Heavy rain (>10mm/h)  
✅ Extreme heat (>42°C)  
✅ Storm/cyclone (wind >15m/s)  

❌ Health expenses  
❌ Vehicle damage  
❌ Accidents  
❌ Mechanical breakdown  

---

## 🔑 Getting a Weather API Key

1. Go to [openweathermap.org](https://openweathermap.org/api)
2. Sign up for a free account
3. Copy your API key from the dashboard
4. Set `WEATHER_API_KEY=your_key` in `.env`

> **Note:** Without an API key, the app uses mock weather data for demonstration purposes.

---

## 🏗️ Development (without Docker)

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Set env vars
export DATABASE_URL="postgresql://user:pass@localhost:5432/shieldwage"
export JWT_SECRET_KEY="dev-secret"
export SECRET_KEY="dev-secret"

# Train ML model
python ml_model/train.py

# Run Flask
python app.py
```

### Frontend
```bash
cd frontend
npm install
REACT_APP_API_URL=http://localhost:5000/api npm start
```

---

## 📄 License

MIT — free to use, modify, and distribute.

---

*ShieldWage — Because every delivery counts. 🛵*
