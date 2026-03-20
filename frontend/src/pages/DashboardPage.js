// ShieldWage - Dashboard Page
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { weatherAPI, claimsAPI, notificationsAPI } from '../utils/api';

function RiskBadge({ level }) {
  const cfg = {
    low: { color: 'var(--green)', bg: 'var(--green-dim)', label: 'LOW RISK' },
    medium: { color: 'var(--accent)', bg: 'rgba(245,158,11,0.12)', label: 'MEDIUM RISK' },
    high: { color: 'var(--red)', bg: 'var(--red-dim)', label: 'HIGH RISK' },
  }[level] || { color: 'var(--text-muted)', bg: 'var(--border)', label: 'UNKNOWN' };
  return (
    <span style={{
      background: cfg.bg, color: cfg.color,
      padding: '0.2rem 0.7rem', borderRadius: 100,
      fontSize: '0.65rem', fontWeight: 700,
      fontFamily: 'var(--font-display)', letterSpacing: '0.06em',
    }}>
      {cfg.label}
    </span>
  );
}

function WeatherBar({ weather }) {
  if (!weather) return null;
  const icons = { Rain: '🌧️', Drizzle: '🌦️', Thunderstorm: '⛈️', Clear: '☀️', Clouds: '⛅', Haze: '🌫️' };
  const icon = icons[weather.condition] || '🌡️';
  const hasTrigger = weather.triggers?.length > 0;

  return (
    <div style={{
      background: hasTrigger ? 'rgba(244,63,94,0.08)' : 'var(--bg-card)',
      border: `1px solid ${hasTrigger ? 'rgba(244,63,94,0.3)' : 'var(--border)'}`,
      borderRadius: 'var(--radius)',
      padding: '0.9rem 1rem',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <span style={{ fontSize: '1.4rem' }}>{icon}</span>
        <div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>
            {weather.city?.toUpperCase()}
          </p>
          <p style={{ fontSize: '0.85rem', fontWeight: 500 }}>
            {weather.description} · {weather.temperature?.toFixed(0)}°C
          </p>
        </div>
      </div>
      {hasTrigger && (
        <span style={{
          background: 'rgba(244,63,94,0.2)', color: 'var(--red)',
          padding: '0.2rem 0.6rem', borderRadius: 100,
          fontSize: '0.65rem', fontWeight: 700, fontFamily: 'var(--font-display)',
        }}>
          ALERT
        </span>
      )}
    </div>
  );
}

function QuickAction({ icon, label, color, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', padding: '1rem 0.75rem',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        gap: '0.5rem', cursor: 'pointer', transition: 'all 0.15s ease',
        flex: 1,
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      <span style={{ fontSize: '1.3rem' }}>{icon}</span>
      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'center' }}>{label}</span>
    </button>
  );
}

export default function DashboardPage() {
  const { user, loadUser } = useAuth();
  const navigate = useNavigate();
  const [weather, setWeather] = useState(null);
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [checkingWeather, setCheckingWeather] = useState(false);
  const [triggerMsg, setTriggerMsg] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [wRes, sRes, nRes, uRes] = await Promise.allSettled([
        weatherAPI.current(user.city),
        claimsAPI.stats(),
        notificationsAPI.list(),
        notificationsAPI.unreadCount(),
      ]);
      if (wRes.status === 'fulfilled') setWeather(wRes.value.data);
      if (sRes.status === 'fulfilled') setStats(sRes.value.data);
      if (nRes.status === 'fulfilled') setNotifications(nRes.value.data.notifications?.slice(0, 3) || []);
      if (uRes.status === 'fulfilled') setUnread(uRes.value.data.unread_count || 0);
    } catch { /* silent */ }
  }, [user.city]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCheckTrigger = async () => {
    setCheckingWeather(true);
    setTriggerMsg('');
    try {
      const res = await weatherAPI.checkTrigger();
      if (res.data.triggered) {
        setTriggerMsg(`✅ Claim triggered! ₹${res.data.payout_amount?.toFixed(0)} payout initiated.`);
        await loadUser();
        fetchData();
      } else {
        setTriggerMsg(`ℹ️ ${res.data.message || 'No severe weather detected.'}`);
      }
    } catch (e) {
      setTriggerMsg('❌ ' + (e.response?.data?.error || 'Check failed'));
    } finally {
      setCheckingWeather(false);
    }
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const weeklyEarning = (user.daily_income * 6).toFixed(0);

  return (
    <div className="page">
      {/* Header */}
      <div className="fade-up" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {greeting()}
            </p>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', lineHeight: 1.2, marginTop: '0.2rem' }}>
              {user.full_name.split(' ')[0]} 👋
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
              {user.delivery_platform} · {user.city?.charAt(0).toUpperCase() + user.city?.slice(1)}
            </p>
          </div>
          <button
            style={{
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', padding: '0.5rem 0.75rem',
              position: 'relative', cursor: 'pointer',
            }}
            onClick={() => navigate('/profile')}
          >
            <span style={{ fontSize: '1.1rem' }}>🔔</span>
            {unread > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                background: 'var(--red)', color: '#fff',
                width: 16, height: 16, borderRadius: '50%',
                fontSize: '0.6rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{unread}</span>
            )}
          </button>
        </div>
      </div>

      {/* Coverage Hero Card */}
      <div className="fade-up stagger-1" style={{
        background: user.coverage_active
          ? 'linear-gradient(135deg, #0f2720 0%, #0a1f17 100%)'
          : 'var(--bg-card)',
        border: `1px solid ${user.coverage_active ? 'rgba(16,185,129,0.35)' : 'var(--border)'}`,
        borderRadius: 'var(--radius)',
        padding: '1.25rem',
        marginBottom: '1rem',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
          <div>
            <p className="section-title">Coverage Status</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
              <span style={{
                width: 8, height: 8, borderRadius: '50%',
                background: user.coverage_active ? 'var(--green)' : 'var(--text-muted)',
                animation: user.coverage_active ? 'pulse-dot 2s infinite' : 'none',
              }} />
              <span style={{
                fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem',
                color: user.coverage_active ? 'var(--green)' : 'var(--text-muted)',
              }}>
                {user.coverage_active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
          </div>
          <RiskBadge level={user.risk_score} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          {[
            { label: 'Daily Income', value: `₹${user.daily_income?.toLocaleString('en-IN')}`, icon: '💰' },
            { label: 'Weekly Earn', value: `₹${parseInt(weeklyEarning)?.toLocaleString('en-IN')}`, icon: '📈' },
            { label: 'Weekly Premium', value: `₹${user.weekly_premium?.toFixed(2)}`, icon: '🛡️' },
            { label: 'Working Hrs', value: `${user.working_hours}h/day`, icon: '⏱️' },
          ].map((item, i) => (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.04)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem',
            }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {item.icon} {item.label}
              </p>
              <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', marginTop: '0.2rem' }}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Weather */}
      <div className="fade-up stagger-2" style={{ marginBottom: '1rem' }}>
        <p className="section-title">Current Weather</p>
        <WeatherBar weather={weather} />
      </div>

      {/* Trigger alert */}
      {triggerMsg && (
        <div className={`alert ${triggerMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}
          style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
          {triggerMsg}
        </div>
      )}

      {/* Quick Actions */}
      <div className="fade-up stagger-3" style={{ marginBottom: '1rem' }}>
        <p className="section-title">Quick Actions</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
          <QuickAction icon={user.coverage_active ? '⏸️' : '▶️'}
            label={user.coverage_active ? 'Pause' : 'Activate'}
            color="var(--green)"
            onClick={() => navigate('/coverage')} />
          <QuickAction icon="🌦️" label="Check Weather"
            color="var(--blue)"
            onClick={handleCheckTrigger} />
          <QuickAction icon="📋" label="Claims"
            color="var(--accent)"
            onClick={() => navigate('/claims')} />
          <QuickAction icon="👤" label="Profile"
            color="var(--text-secondary)"
            onClick={() => navigate('/profile')} />
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="fade-up stagger-4" style={{ marginBottom: '1rem' }}>
          <p className="section-title">Claim Summary</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
            {[
              { label: 'Total Claims', value: stats.total_claims, color: 'var(--text-primary)' },
              { label: 'Paid', value: stats.paid_claims, color: 'var(--green)' },
              { label: 'Received', value: `₹${(stats.total_payout_received || 0).toLocaleString('en-IN')}`, color: 'var(--accent)' },
            ].map((s, i) => (
              <div key={i} className="card" style={{ textAlign: 'center' }}>
                <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', color: s.color }}>
                  {s.value}
                </p>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '0.2rem' }}>
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Notifications */}
      {notifications.length > 0 && (
        <div className="fade-up">
          <p className="section-title">Recent Notifications</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {notifications.map(n => (
              <div key={n.id} className="card" style={{
                display: 'flex', gap: '0.75rem', alignItems: 'flex-start',
                opacity: n.is_read ? 0.6 : 1,
              }}>
                <span style={{ fontSize: '1rem', flexShrink: 0, marginTop: '0.1rem' }}>
                  {{ claim: '📋', weather: '🌧️', payment: '💸', premium: '🛡️' }[n.type] || '🔔'}
                </span>
                <div>
                  <p style={{ fontWeight: 600, fontSize: '0.82rem' }}>{n.title}</p>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginTop: '0.1rem' }}>{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
