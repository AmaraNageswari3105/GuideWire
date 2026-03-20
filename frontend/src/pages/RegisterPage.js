// ShieldWage - Registration Page (Multi-step)
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../App';

const CITIES = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai',
  'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat'];
const PLATFORMS = ['Zomato', 'Swiggy', 'Blinkit', 'Zepto', 'Dunzo', 'BigBasket', 'Other'];
const VEHICLES = ['Bicycle', 'Two-Wheeler (Petrol)', 'Two-Wheeler (EV)', 'Three-Wheeler', 'Four-Wheeler'];

const STEPS = [
  { title: 'Personal Info', subtitle: 'Your basic details' },
  { title: 'Work Details', subtitle: 'Your delivery profile' },
  { title: 'Set Password', subtitle: 'Secure your account' },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '',
    city: '', delivery_platform: '', daily_income: '',
    working_hours: '', experience_years: '', vehicle_type: '',
    password: '', confirm_password: '',
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const validateStep = () => {
    if (step === 0) {
      if (!form.full_name.trim()) return 'Full name is required';
      if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Valid email required';
      if (!/^\d{10}$/.test(form.phone)) return 'Valid 10-digit phone required';
    }
    if (step === 1) {
      if (!form.city) return 'Select your city';
      if (!form.delivery_platform) return 'Select your platform';
      if (!form.daily_income || form.daily_income <= 0) return 'Enter daily income';
      if (!form.working_hours || form.working_hours <= 0) return 'Enter working hours';
      if (!form.vehicle_type) return 'Select vehicle type';
    }
    if (step === 2) {
      if (form.password.length < 6) return 'Password must be 6+ characters';
      if (form.password !== form.confirm_password) return 'Passwords do not match';
    }
    return null;
  };

  const next = () => {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError('');
    setStep(s => s + 1);
  };

  const handleSubmit = async () => {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (e) {
      setError(e.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top bar */}
      <div style={{ padding: '1.5rem 1.25rem 0' }}>
        <Logo size={28} />
      </div>

      {/* Progress */}
      <div style={{ padding: '1.25rem 1.25rem 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          {STEPS.map((s, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: i <= step ? 'var(--accent)' : 'var(--border)',
                color: i <= step ? '#0a0f1a' : 'var(--text-muted)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto', fontSize: '0.75rem', fontWeight: 700,
                fontFamily: 'var(--font-display)',
                transition: 'all 0.2s ease',
              }}>
                {i < step ? '✓' : i + 1}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', height: 2, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{
            width: `${((step) / (STEPS.length - 1)) * 100}%`,
            background: 'var(--accent)', transition: 'width 0.3s ease',
          }} />
        </div>
        <div style={{ marginTop: '1rem' }}>
          <p className="section-title">{`Step ${step + 1} of ${STEPS.length}`}</p>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>{STEPS[step].title}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{STEPS[step].subtitle}</p>
        </div>
      </div>

      <div style={{ flex: 1, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        {error && <div className="alert alert-error">{error}</div>}

        {/* Step 0: Personal */}
        {step === 0 && <>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" placeholder="Rahul Kumar" value={form.full_name}
              onChange={e => set('full_name', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" placeholder="rahul@email.com" value={form.email}
              onChange={e => set('email', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input className="form-input" type="tel" placeholder="9876543210" maxLength={10} value={form.phone}
              onChange={e => set('phone', e.target.value.replace(/\D/g, ''))} />
          </div>
        </>}

        {/* Step 1: Work */}
        {step === 1 && <>
          <div className="form-group">
            <label className="form-label">City</label>
            <select className="form-input" value={form.city} onChange={e => set('city', e.target.value)}>
              <option value="">Select city</option>
              {CITIES.map(c => <option key={c} value={c.toLowerCase()}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Delivery Platform</label>
            <select className="form-input" value={form.delivery_platform} onChange={e => set('delivery_platform', e.target.value)}>
              <option value="">Select platform</option>
              {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label">Daily Income (₹)</label>
              <input className="form-input" type="number" placeholder="600" value={form.daily_income}
                onChange={e => set('daily_income', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Hours/Day</label>
              <input className="form-input" type="number" placeholder="8" value={form.working_hours}
                onChange={e => set('working_hours', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Experience (Years, Optional)</label>
            <input className="form-input" type="number" placeholder="2" value={form.experience_years}
              onChange={e => set('experience_years', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Vehicle Type</label>
            <select className="form-input" value={form.vehicle_type} onChange={e => set('vehicle_type', e.target.value)}>
              <option value="">Select vehicle</option>
              {VEHICLES.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </>}

        {/* Step 2: Password */}
        {step === 2 && <>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="Min. 6 characters" value={form.password}
              onChange={e => set('password', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input className="form-input" type="password" placeholder="Repeat password" value={form.confirm_password}
              onChange={e => set('confirm_password', e.target.value)} />
          </div>
          <div className="card" style={{ background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              🔒 By registering, you agree to ShieldWage's income-loss insurance terms.
              This covers income disruption due to weather events only.
            </p>
          </div>
        </>}

        <div style={{ marginTop: 'auto', paddingTop: '1rem', display: 'flex', gap: '0.75rem' }}>
          {step > 0 && (
            <button className="btn-outline" style={{ flex: 1 }}
              onClick={() => { setError(''); setStep(s => s - 1); }}>
              Back
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button className="btn-primary" style={{ flex: 2 }} onClick={next}>Continue</button>
          ) : (
            <button
              className="btn-primary"
              style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Creating…</> : 'Create Account'}
            </button>
          )}
        </div>

        {step === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Already registered?{' '}
            <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Sign in</Link>
          </p>
        )}
      </div>
    </div>
  );
}
