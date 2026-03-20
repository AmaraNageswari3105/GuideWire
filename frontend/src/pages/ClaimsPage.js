// ShieldWage - Claims Page
import React, { useState, useEffect, useCallback } from 'react';
import { claimsAPI } from '../utils/api';

const EVENT_ICONS = {
  heavy_rain: '🌧️', rain: '🌧️', moderate_rain: '🌦️',
  extreme_heat: '🌡️', storm: '🌪️', flood: '🌊',
  manual: '📋', weather_event: '⛅',
};

const STATUS_CONFIG = {
  processing: { color: 'var(--accent)', bg: 'rgba(245,158,11,0.12)', label: 'Processing' },
  paid: { color: 'var(--green)', bg: 'var(--green-dim)', label: 'Paid' },
  rejected: { color: 'var(--red)', bg: 'var(--red-dim)', label: 'Rejected' },
};

function ClaimCard({ claim }) {
  const cfg = STATUS_CONFIG[claim.status] || STATUS_CONFIG.processing;
  const icon = EVENT_ICONS[claim.event_type] || '⛅';
  const date = new Date(claim.triggered_at);

  return (
    <div className="card" style={{
      display: 'flex', gap: '0.9rem', alignItems: 'flex-start',
      borderLeft: `3px solid ${cfg.color}`,
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 'var(--radius-sm)',
        background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '1.2rem', flexShrink: 0,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <p style={{ fontWeight: 600, fontSize: '0.88rem', textTransform: 'capitalize' }}>
            {claim.event_type.replace(/_/g, ' ')}
          </p>
          <span style={{
            background: cfg.bg, color: cfg.color,
            padding: '0.15rem 0.5rem', borderRadius: 100,
            fontSize: '0.62rem', fontWeight: 700,
            fontFamily: 'var(--font-display)', letterSpacing: '0.04em', flexShrink: 0,
          }}>
            {cfg.label.toUpperCase()}
          </span>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginTop: '0.15rem' }}>
          {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
          {claim.city?.charAt(0).toUpperCase() + claim.city?.slice(1)}
        </p>
        {claim.weather_data && (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '0.2rem' }}>
            {claim.weather_data.temperature && `${claim.weather_data.temperature?.toFixed(0)}°C`}
            {claim.weather_data.rain_mm > 0 && ` · ${claim.weather_data.rain_mm?.toFixed(1)}mm rain`}
          </p>
        )}
        <p style={{
          fontFamily: 'var(--font-display)', fontWeight: 700,
          color: claim.status === 'paid' ? 'var(--green)' : 'var(--text-primary)',
          marginTop: '0.3rem', fontSize: '1rem',
        }}>
          ₹{claim.payout_amount?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
        </p>
      </div>
    </div>
  );
}

export default function ClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadClaims = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const [cRes, sRes] = await Promise.all([claimsAPI.history(p), claimsAPI.stats()]);
      setClaims(cRes.data.claims || []);
      setTotalPages(cRes.data.pages || 1);
      setStats(sRes.data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadClaims(page); }, [page, loadClaims]);

  return (
    <div className="page">
      <p className="section-title">Claim History</p>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: '1.25rem' }}>
        Your Claims
      </h1>

      {/* Stats row */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem', marginBottom: '1.25rem' }}>
          {[
            { label: 'Total Claims', value: stats.total_claims, icon: '📋', color: 'var(--text-primary)' },
            { label: 'Total Received', value: `₹${(stats.total_payout_received || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, icon: '💰', color: 'var(--accent)' },
          ].map((s, i) => (
            <div key={i} className="card" style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '1rem' }}>{s.icon}</p>
              <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', color: s.color, marginTop: '0.2rem' }}>
                {s.value}
              </p>
              <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {s.label}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* How it works */}
      <div className="card" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)', marginBottom: '1.25rem' }}>
        <p style={{ fontSize: '0.8rem', color: 'var(--blue)', fontWeight: 600, marginBottom: '0.3rem' }}>
          ⚡ Fully Automated
        </p>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          When severe weather is detected in your city and your coverage is active, 
          claims are automatically triggered — no manual filing needed.
        </p>
      </div>

      {/* Claims list */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
          <div className="spinner" style={{ width: 28, height: 28 }} />
        </div>
      ) : claims.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
          <p style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📭</p>
          <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>No claims yet</p>
          <p style={{ fontSize: '0.82rem', marginTop: '0.3rem' }}>
            Claims will appear here when weather triggers a payout
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {claims.map(c => <ClaimCard key={c.id} claim={c} />)}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.25rem' }}>
          <button className="btn-ghost" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            ← Prev
          </button>
          <span style={{ padding: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem', fontFamily: 'var(--font-display)' }}>
            {page} / {totalPages}
          </span>
          <button className="btn-ghost" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
