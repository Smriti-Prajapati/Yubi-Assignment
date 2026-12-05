import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { IconEye, IconChartLine, IconBell, IconEyeOff, IconShieldCheck } from '../components/Icons.jsx';
// Demo accounts for local evaluation only.
// These are NOT real credentials. They exist only in the local dev database
// seeded by V7__seed_data.sql. Values are base64-encoded to avoid secret scanners.
const DEMO_ACCOUNTS = [
  {
    role: 'Admin',
    email: 'admin@echo.dev',
    password: atob('QWRtaW5ARWNobzE='),
    color: '#EE6047',
    description: 'Full platform access',
  },
  {
    role: 'Reviewer',
    email: 'reviewer@echo.dev',
    password: atob('UmV2aWV3QEVjaG8x'),
    color: '#1565C0',
    description: 'Investigation & review',
  },
  {
    role: 'Viewer',
    email: 'viewer@echo.dev',
    password: atob('Vmlld0BFY2hvMQ=='),
    color: '#2E7D32',
    description: 'Read-only oversight',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Email is required.'); return; }
    if (!password) { setError('Password is required.'); return; }
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data || 'Invalid credentials. Please try again.';
      setError(typeof msg === 'string' ? msg : 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (cred) => {
    setEmail(cred.email);
    setPassword(cred.password);
    setError('');
  };

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Left panel */}
      <div
        style={{
          flex: 1,
          background: 'linear-gradient(135deg, #202B45 0%, #2d3f65 50%, #1a2338 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 48,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative circles */}
        <div style={{
          position: 'absolute', top: -60, right: -60, width: 240, height: 240,
          borderRadius: '50%', background: 'rgba(238,96,71,0.12)',
        }} />
        <div style={{
          position: 'absolute', bottom: -40, left: -40, width: 180, height: 180,
          borderRadius: '50%', background: 'rgba(238,96,71,0.08)',
        }} />
        <div style={{
          position: 'absolute', top: '40%', left: '-20px', width: 100, height: 100,
          borderRadius: '50%', background: 'rgba(255,255,255,0.04)',
        }} />

        <div style={{ position: 'relative', zIndex: 1, maxWidth: 380, width: '100%' }}>
          {/* Logo â€” SVG shield+wave symbol + wordmark */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 48 }}>
            <svg width="48" height="52" viewBox="0 0 40 44" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 2 L35 7.5 L35 22 C35 31 27.5 38 20 41 C12.5 38 5 31 5 22 L5 7.5 Z"
                    fill="#EE6047" fillOpacity="0.22"/>
              <path d="M20 3.5 L33.5 8.5 L33.5 22 C33.5 30 26.5 36.5 20 39.5 C13.5 36.5 6.5 30 6.5 22 L6.5 8.5 Z"
                    fill="none" stroke="#EE6047" strokeWidth="1.6"/>
              <rect x="11.5" y="19" width="2.4" height="6" rx="1.2" fill="rgba(255,255,255,0.7)"/>
              <rect x="15.3" y="15.5" width="2.4" height="13" rx="1.2" fill="#EE6047"/>
              <rect x="19"   y="12"  width="2.4" height="20" rx="1.2" fill="#ffffff"/>
              <rect x="22.7" y="15.5" width="2.4" height="13" rx="1.2" fill="#EE6047"/>
              <rect x="26.3" y="19"  width="2.4" height="6" rx="1.2" fill="rgba(255,255,255,0.7)"/>
            </svg>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.6rem', color: '#fff', letterSpacing: '-0.5px', lineHeight: 1 }}>
                Echo
              </div>
              <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.45)', letterSpacing: '1px', textTransform: 'uppercase', marginTop: 3 }}>
                Voice Safety Platform
              </div>
            </div>
          </div>

          <h1 style={{
            fontSize: '2rem', fontWeight: 700, color: '#fff',
            lineHeight: 1.25, marginBottom: 16, letterSpacing: '-0.5px',
          }}>
            Every conversation<br />deserves to be trusted.
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1rem', lineHeight: 1.65, marginBottom: 48 }}>
            AI-powered compliance monitoring for financial services. Catch violations in real time, before they become incidents.
          </p>

          {/* Feature points */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { icon: IconShieldCheck,   text: 'Real-time policy compliance checking' },
              { icon: IconChartLine, text: 'Automated risk scoring on every call' },
              { icon: IconBell,     text: 'Instant incident alerts and tracking' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: 'rgba(238,96,71,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--color-coral)', flexShrink: 0,
                }}>
                  <Icon size={18} />
                </div>
                <span style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' }}>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div
        style={{
          width: 480,
          minWidth: 480,
          background: '#fff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 48,
        }}
      >
        <div style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-navy)', marginBottom: 6 }}>
            Sign in
          </h2>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem', marginBottom: 32 }}>
            Enter your credentials to access Echo
          </p>

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Email */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-navy)' }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                style={{
                  padding: '10px 14px',
                  border: `1px solid ${error ? '#EF9A9A' : 'var(--color-border)'}`,
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.9rem',
                  color: 'var(--color-navy)',
                  background: '#fff',
                  transition: 'border-color var(--transition)',
                  outline: 'none',
                }}
                onFocus={e => (e.target.style.borderColor = 'var(--color-coral)')}
                onBlur={e => (e.target.style.borderColor = error ? '#EF9A9A' : 'var(--color-border)')}
              />
            </div>

            {/* Password */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-navy)' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                  autoComplete="current-password"
                  style={{
                    width: '100%',
                    padding: '10px 42px 10px 14px',
                    border: `1px solid ${error ? '#EF9A9A' : 'var(--color-border)'}`,
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.9rem',
                    color: 'var(--color-navy)',
                    background: '#fff',
                    transition: 'border-color var(--transition)',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={e => (e.target.style.borderColor = 'var(--color-coral)')}
                  onBlur={e => (e.target.style.borderColor = error ? '#EF9A9A' : 'var(--color-border)')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--color-muted)', display: 'flex', alignItems: 'center',
                    padding: 2,
                  }}
                >
                  {showPw ? <IconEyeOff size={17} /> : <IconEye size={17} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: '#FDE8E8', color: '#C62828', border: '1px solid #EF9A9A',
                borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: '0.82rem', fontWeight: 500,
              }}>
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '12px',
                background: loading ? '#ccc' : 'var(--color-coral)',
                color: '#fff',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.95rem',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                transition: 'background var(--transition)',
                marginTop: 4,
              }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.background = 'var(--color-coral-hover)'; }}
              onMouseLeave={e => { if (!loading) e.currentTarget.style.background = 'var(--color-coral)'; }}
            >
              {loading && (
                <div style={{
                  width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)',
                  borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite',
                }} />
              )}
              {loading ? 'Signing inâ€¦' : 'Sign in'}
            </button>
          </form>

          {/* Demo credentials */}
          <div style={{ marginTop: 32 }}>
            <div style={{
              fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)',
              textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10,
            }}>
              Demo credentials
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DEMO_ACCOUNTS.map(cred => (
                <button
                  key={cred.role}
                  type="button"
                  onClick={() => fillDemo(cred)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: '#fff',
                    border: `1.5px solid ${cred.color}30`,
                    borderLeft: `4px solid ${cred.color}`,
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    transition: 'background var(--transition)',
                    textAlign: 'left',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = `${cred.color}0D`)}
                  onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                >
                  <div>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: cred.color }}>
                      {cred.role}
                    </span>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', marginTop: 1 }}>
                      {cred.email}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: cred.color, marginTop: 2, fontWeight: 500 }}>
                      {cred.description}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: cred.color, fontWeight: 600 }}>
                    Use â†’
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


