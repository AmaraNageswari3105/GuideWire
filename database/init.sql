-- ShieldWage PostgreSQL Schema
-- Initial database setup

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    password_hash VARCHAR(256) NOT NULL,
    city VARCHAR(50) NOT NULL,
    delivery_platform VARCHAR(50) NOT NULL,
    daily_income FLOAT NOT NULL DEFAULT 0,
    working_hours FLOAT NOT NULL DEFAULT 8,
    experience_years FLOAT DEFAULT 0,
    vehicle_type VARCHAR(30) NOT NULL,
    coverage_active BOOLEAN DEFAULT FALSE,
    risk_score VARCHAR(10) DEFAULT 'medium',
    weekly_premium FLOAT DEFAULT 49.0,
    bank_account VARCHAR(20),
    bank_ifsc VARCHAR(15),
    bank_name VARCHAR(100),
    is_flagged BOOLEAN DEFAULT FALSE,
    flag_reason VARCHAR(200),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Claims table
CREATE TABLE IF NOT EXISTS claims (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    weather_data JSONB,
    payout_amount FLOAT NOT NULL,
    status VARCHAR(20) DEFAULT 'processing',
    city VARCHAR(50) NOT NULL,
    triggered_at TIMESTAMP DEFAULT NOW(),
    paid_at TIMESTAMP
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    message VARCHAR(500) NOT NULL,
    type VARCHAR(30) NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_claims_user_id ON claims(user_id);
CREATE INDEX IF NOT EXISTS idx_claims_triggered_at ON claims(triggered_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);

-- Seed demo user (password: demo1234)
INSERT INTO users (
    full_name, email, phone, password_hash, city,
    delivery_platform, daily_income, working_hours,
    experience_years, vehicle_type, coverage_active,
    risk_score, weekly_premium
) VALUES (
    'Demo Partner',
    'demo@shieldwage.in',
    '9999999999',
    'pbkdf2:sha256:600000$demoHashForTesting$placeholder',
    'hyderabad',
    'Swiggy',
    650.0,
    9.0,
    2.5,
    'Two-Wheeler (Petrol)',
    TRUE,
    'medium',
    78.5
) ON CONFLICT (email) DO NOTHING;

-- Seed sample notifications
INSERT INTO notifications (user_id, title, message, type)
SELECT id, '🎉 Welcome to ShieldWage!',
       'Your income protection coverage is ready. Activate it to get started.',
       'claim'
FROM users WHERE email = 'demo@shieldwage.in'
ON CONFLICT DO NOTHING;
