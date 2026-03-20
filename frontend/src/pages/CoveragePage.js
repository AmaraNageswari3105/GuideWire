// ShieldWage - Coverage Page
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { profileAPI, riskAPI } from '../utils/api';

function Shield({ active, size = 80 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="sg" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor={active ? '#10b981' : '#f59e0b'} stopOpacity="0.4" />
          <stop offset="100%" stopColor={active ? '#064e3b' : '#78350f'} stopOpacity="0.05" />
        </radialGradient>
      </defs>
      <path d="M40 4L8 16v20c0 18.5 13.5 35.8 32 40 18.5-4.2 32-21.5 32-40V16L40 4z"
        fill="url(#sg)" stroke={active ? '#10b981' : '#f59e0b'} strokeWidth="2" />
      {active ? (
        <path d="M26 40l9 9 19-19" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <>
          <line x1="29" y1="29" x2="51" y2="51" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          <line x1="51" y1="29" x2="29" y2="51" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function PremiumBreakdown({ user }) {
  const base = 29;
  const multipliers = { low: 1.0, medium: 1.7, high: 2.8 };
  const mult = multipliers[user.risk_score] || 1.7;
  const incomeAdj = Math.min(user.daily_income / 500, 2.5) * 5;
  return (
    <div className="card" style={{ marginTop: '1rem' }}>
      <p className="section-title" style={{ marginBottom: '0.75rem' }}>Premium Breakdown</p>
      {[
        { label: 'Base premium', value: `₹${base.toFixed(2)}` },
        { label: `Risk multiplier (${user.risk_score})`, value: `×${mult}` },
        { label: 'Income adjustment', value: `+₹${incomeAdj.toFixed(2)}` },
      ].map((r, i) => (
        <div key={i} style={{
          display: 'flex', justifyContent: 'space-between',
          padding: '0.5rem 0',
          borderBottom: i < 2 ? '1px solid var(--border)' : 'none',
          fontSize: '0.85rem',
        }}>
          <span style={{ color: 'var(--text-secondary)' }}>{r.label}</span>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>{r.value}</span>
        </div>
      ))}
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        marginTop: '0.5rem', paddingTop: '0.5rem',
        borderTop: '1px solid var(--border)',
      }}>
        <span style={{ fontWeight: 600 }}>Weekly Total</span>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent)', fontSize: '1.1rem' }}>
          ₹{user.weekly_premium?.toFixed(2)}
        </span>
      </div>
    </div>
  );
}

export default function CoveragePage() {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [recalcLoading, setRecalcLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const handleToggle = async () => {
    setLoading(true);
    setMsg('');
    try {
      const res = await profileAPI.toggleCoverage(!user.coverage_active);
      updateUser({ coverage_active: res.data.coverage_active });
      setMsg(res.data.coverage_active ? '✅ Coverage activated!' : 'ℹ️ Coverage paused.');
    } catch (e) {
      setMsg('❌ ' + (e.response?.data?.error || 'Failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleRecalculate = async () => {
    setRecalcLoading(true);
    try {
      const res = await riskAPI.predict({});
      updateUser({ risk_score: res.data.risk_level, weekly_premium: res.data.weekly_premium });
      setMsg('✅ Risk profile updated!');
    } catch {
      setMsg('❌ Recalculation failed');
    } finally {
      setRecalcLoading(false);
    }
  };

  const coverageEvents = [
    { icon: '🌧️', label: 'Heavy Rain', desc: '>10mm/h rainfall' },
    { icon: '🌡️', label: 'Extreme Heat', desc: 'Temperature >42°C' },
    { icon: '🌪️', label: 'Storm/Cyclone', desc: 'Wind >15 m/s' },
  ];

  return (
    <div className="page">
      <p className="section-title">Income Protection</p>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: '1.5rem' }}>
        Coverage
      </h1>

      {/* Shield visual */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        background: user.coverage_active
          ? 'linear-gradient(135deg, rgba(16,185,129,0.06) 0%, transparent 60%)'
          : 'var(--bg-card)',
        border: `1px solid ${user.coverage_active ? 'rgba(16,185,129,0.25)' : 'var(--border)'}`,
        borderRadius: 'var(--radius)', padding: '2rem 1.25rem',
        marginBottom: '1rem',
      }}>
        <Shield active={user.coverage_active} size={80} />
        <p style={{
          fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700,
          marginTop: '1rem', color: user.coverage_active ? 'var(--green)' : 'var(--text-muted)',
        }}>
          {user.coverage_active ? 'YOU ARE PROTECTED' : 'COVERAGE INACTIVE'}
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '0.3rem', textAlign: 'center' }}>
          {user.coverage_active
            ? `Auto-payouts active · ₹${user.daily_income?.toLocaleString('en-IN')}/day protected`
            : 'Activate to get weather-triggered income protection'}
        </p>
        <button
          className={user.coverage_active ? 'btn-outline' : 'btn-primary'}
          style={{ marginTop: '1.25rem', maxWidth: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          onClick={handleToggle}
          disabled={loading}
        >
          {loading ? <span className="spinner" style={{ width: 16, height: 16 }} /> :
            (user.coverage_active ? '⏸ Pause Coverage' : '▶ Activate Coverage')}
        </button>
      </div>

      {msg && (
        <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}
          style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
          {msg}
        </div>
      )}

      {/* Covered Events */}
      <div style={{ marginBottom: '1rem' }}>
        <p className="section-title">Covered Weather Events</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {coverageEvents.map((e, i) => (
            <div key={i} className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>{e.icon}</span>
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{e.label}</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{e.desc}</p>
              </div>
              <span className="badge badge-green" style={{ marginLeft: 'auto' }}>Covered</span>
            </div>
          ))}
        </div>
      </div>

      {/* NOT covered */}
      <div className="card" style={{ background: 'rgba(244,63,94,0.05)', border: '1px solid rgba(244,63,94,0.2)', marginBottom: '1rem' }}>
        <p className="section-title" style={{ marginBottom: '0.5rem' }}>NOT Covered</p>
        {['Health expenses', 'Vehicle damage', 'Accidents', 'Mechanical breakdown'].map((item, i) => (
          <p key={i} style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', padding: '0.2rem 0' }}>
            ✗ {item}
          </p>
        ))}
      </div>

      <PremiumBreakdown user={user} />

      <button
        className="btn-ghost"
        style={{ width: '100%', marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
        onClick={handleRecalculate}
        disabled={recalcLoading}
      >
        {recalcLoading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : '🔄'}
        Recalculate Risk Profile
      </button>
    </div>
  );
}
