// ShieldWage - Profile Page
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { profileAPI, notificationsAPI } from '../utils/api';
import { useNavigate } from 'react-router-dom';

const CITIES = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai',
  'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat'];
const PLATFORMS = ['Zomato', 'Swiggy', 'Blinkit', 'Zepto', 'Dunzo', 'BigBasket', 'Other'];
const VEHICLES = ['Bicycle', 'Two-Wheeler (Petrol)', 'Two-Wheeler (EV)', 'Three-Wheeler', 'Four-Wheeler'];

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <p className="section-title">{title}</p>
      {children}
    </div>
  );
}

function EditableCard({ title, icon, fields, onSave, saveLabel = 'Save Changes' }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => {
    const f = {};
    fields.forEach(field => { f[field.key] = field.value || ''; });
    return f;
  });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSave = async () => {
    setLoading(true);
    setMsg('');
    try {
      await onSave(form);
      setMsg('✅ Saved');
      setEditing(false);
    } catch (e) {
      setMsg('❌ ' + (e.response?.data?.error || 'Failed to save'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>{icon}</span>
          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{title}</p>
        </div>
        <button className="btn-ghost" style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
          onClick={() => setEditing(e => !e)}>
          {editing ? 'Cancel' : 'Edit'}
        </button>
      </div>

      {fields.map(field => (
        <div key={field.key} style={{ marginBottom: '0.75rem' }}>
          {editing ? (
            <div className="form-group">
              <label className="form-label">{field.label}</label>
              {field.options ? (
                <select className="form-input" value={form[field.key]}
                  onChange={e => setForm(p => ({ ...p, [field.key]: e.target.value }))}>
                  <option value="">Select</option>
                  {field.options.map(o => <option key={o} value={o.toLowerCase()}>{o}</option>)}
                </select>
              ) : (
                <input className="form-input" type={field.type || 'text'}
                  value={form[field.key]}
                  onChange={e => setForm(p => ({ ...p, [field.key]: e.target.value }))} />
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{field.label}</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 500, fontFamily: field.mono ? 'var(--font-display)' : 'inherit' }}>
                {field.display ? field.display(form[field.key]) : (form[field.key] || '—')}
              </span>
            </div>
          )}
        </div>
      ))}

      {editing && (
        <>
          {msg && (
            <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}
              style={{ marginBottom: '0.75rem', fontSize: '0.8rem' }}>
              {msg}
            </div>
          )}
          <button className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            onClick={handleSave} disabled={loading}>
            {loading ? <><span className="spinner" style={{ width: 14, height: 14 }} />{saveLabel}…</> : saveLabel}
          </button>
        </>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const handleLoadNotifs = async () => {
    if (!showNotifs) {
      try {
        const res = await notificationsAPI.list();
        setNotifications(res.data.notifications || []);
        await notificationsAPI.markRead();
      } catch { /* silent */ }
    }
    setShowNotifs(v => !v);
  };

  const riskColors = { low: 'var(--green)', medium: 'var(--accent)', high: 'var(--red)' };

  return (
    <div className="page">
      {/* Profile Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '1rem',
        marginBottom: '1.5rem',
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', padding: '1.25rem',
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.3rem', color: '#0a0f1a',
          flexShrink: 0,
        }}>
          {user.full_name?.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem' }}>
            {user.full_name}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{user.email}</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{user.phone}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{
            color: riskColors[user.risk_score],
            fontFamily: 'var(--font-display)', fontWeight: 700,
            fontSize: '0.7rem', textTransform: 'uppercase',
          }}>
            {user.risk_score} risk
          </span>
          <p style={{ color: 'var(--accent)', fontFamily: 'var(--font-display)', fontWeight: 700, marginTop: '0.2rem' }}>
            ₹{user.weekly_premium?.toFixed(0)}/wk
          </p>
        </div>
      </div>

      {/* Flagged warning */}
      {user.is_flagged && (
        <div className="alert alert-error" style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
          ⚠️ Your account has been flagged for review. Contact support.
        </div>
      )}

      <Section title="Personal Details">
        <EditableCard
          title="Personal Info" icon="👤"
          fields={[
            { key: 'full_name', label: 'Full Name', value: user.full_name },
          ]}
          onSave={async (data) => {
            const res = await profileAPI.update(data);
            updateUser(res.data.user);
          }}
        />
      </Section>

      <Section title="Work Details">
        <EditableCard
          title="Delivery Profile" icon="🚴"
          fields={[
            { key: 'city', label: 'City', value: user.city, options: CITIES, display: v => v?.charAt(0).toUpperCase() + v?.slice(1) },
            { key: 'delivery_platform', label: 'Platform', value: user.delivery_platform, options: PLATFORMS },
            { key: 'vehicle_type', label: 'Vehicle', value: user.vehicle_type, options: VEHICLES },
            { key: 'daily_income', label: 'Daily Income (₹)', value: String(user.daily_income), type: 'number', mono: true, display: v => `₹${parseFloat(v).toLocaleString('en-IN')}` },
            { key: 'working_hours', label: 'Hours/Day', value: String(user.working_hours), type: 'number', display: v => `${v}h` },
            { key: 'experience_years', label: 'Experience (Years)', value: String(user.experience_years || 0), type: 'number', display: v => `${v} yrs` },
          ]}
          onSave={async (data) => {
            const res = await profileAPI.update(data);
            updateUser(res.data.user);
          }}
        />
      </Section>

      <Section title="Bank Details">
        <EditableCard
          title="Payout Account" icon="🏦"
          saveLabel="Save Bank Details"
          fields={[
            { key: 'bank_account', label: 'Account Number', value: user.bank_account || '', type: 'text', mono: true, display: v => v ? `****${v.slice(-4)}` : 'Not added' },
            { key: 'bank_ifsc', label: 'IFSC Code', value: user.bank_ifsc || '', mono: true, display: v => v || 'Not added' },
            { key: 'bank_name', label: 'Bank Name', value: user.bank_name || '', display: v => v || 'Not added' },
          ]}
          onSave={async (data) => {
            await profileAPI.updateBank(data);
            updateUser(data);
          }}
        />
      </Section>

      {/* Notifications panel */}
      <Section title="Notifications">
        <div className="card">
          <button
            style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-primary)' }}
            onClick={handleLoadNotifs}
          >
            <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>🔔 View All Notifications</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{showNotifs ? '▲' : '▼'}</span>
          </button>
          {showNotifs && (
            <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {notifications.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', padding: '1rem' }}>No notifications</p>
              ) : notifications.map(n => (
                <div key={n.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                  <p style={{ fontWeight: 600, fontSize: '0.8rem' }}>{n.title}</p>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '0.1rem' }}>{n.message}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.68rem', marginTop: '0.2rem' }}>
                    {new Date(n.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* App info */}
      <div className="card" style={{ marginBottom: '1rem', background: 'rgba(245,158,11,0.04)' }}>
        <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.78rem', color: 'var(--accent)', letterSpacing: '0.05em' }}>
          SHIELDWAGE v1.0
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.3rem', lineHeight: 1.6 }}>
          Income-loss protection for Q-Commerce delivery partners.
          Weather-triggered automatic payouts. Not health or vehicle insurance.
        </p>
      </div>

      <button className="btn-outline" style={{ color: 'var(--red)', borderColor: 'rgba(244,63,94,0.3)' }}
        onClick={() => { logout(); navigate('/login'); }}>
        Sign Out
      </button>
    </div>
  );
}
