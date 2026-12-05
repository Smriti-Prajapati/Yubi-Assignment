import React, { useEffect, useState } from 'react';
import api from '../services/api.js';
import { useRole } from '../context/RoleContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { IconCheckCircle, IconCpu, IconDatabase, IconEdit, IconEye, IconEyeOff, IconInfo, IconLock, IconSave, IconShieldWarning, IconUser, IconWarning, IconX } from '../components/Icons.jsx';
// â”€â”€ Sub-components â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function SectionCard({ title, icon: Icon, children }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 'var(--radius-md)',
      border: '1px solid var(--color-border)', padding: 24,
      boxShadow: '0 1px 4px var(--color-shadow)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: 'var(--color-light-grey)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--color-coral)', flexShrink: 0,
        }}>
          <Icon size={18} />
        </div>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-navy)' }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function InfoRow({ label, value, mono }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '10px 0', borderBottom: '1px solid var(--color-border)',
    }}>
      <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>{label}</span>
      <span style={{
        fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)',
        fontFamily: mono ? 'monospace' : undefined,
      }}>
        {value ?? 'â€”'}
      </span>
    </div>
  );
}

function HealthIndicator({ label, status }) {
  const up = status === 'UP';
  const unknown = !status;
  const Icon = up ? CheckCircle : unknown ? AlertTriangle : XCircle;
  const color = up ? '#2E7D32' : unknown ? '#E65100' : '#C62828';
  const text = up ? 'Healthy' : unknown ? 'Unknown' : 'Down';
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '10px 0', borderBottom: '1px solid var(--color-border)',
    }}>
      <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Icon size={16} style={{ color }} />
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color }}>{text}</span>
      </div>
    </div>
  );
}

function StatusPill({ active, labelOn = 'Enabled', labelOff = 'Disabled' }) {
  return (
    <span style={{
      padding: '3px 12px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '0.4px',
      background: active ? 'var(--color-soft-green)' : 'var(--color-light-grey)',
      color: active ? '#2E7D32' : 'var(--color-muted)',
    }}>
      {active ? labelOn : labelOff}
    </span>
  );
}


// -- Evaluation Configuration Section ------------------------------------------

function ToggleRow({ label, description, enabled, onToggle, saving, isAdmin }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '14px 0', borderBottom: '1px solid var(--color-border)',
    }}>
      <div style={{ flex: 1, paddingRight: 16 }}>
        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: 3 }}>
          {label}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', lineHeight: 1.5 }}>
          {description}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          padding: '3px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700,
          letterSpacing: '0.3px', textTransform: 'uppercase',
          background: enabled ? '#E8F2E5' : 'var(--color-light-grey)',
          color: enabled ? '#2E7D32' : 'var(--color-muted)',
          transition: 'all 0.2s ease',
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: enabled ? '#2E7D32' : 'var(--color-muted)' }} />
          {enabled ? 'Enabled' : 'Disabled'}
        </span>
        {isAdmin && (
          <button onClick={onToggle} disabled={saving} style={{
            padding: '6px 14px',
            background: enabled ? '#FDE8E8' : '#E8F2E5',
            color: enabled ? '#C62828' : '#2E7D32',
            border: `1px solid ${enabled ? '#EF9A9A' : '#A5D6A7'}`,
            borderRadius: 8, fontWeight: 600, fontSize: '0.78rem',
            cursor: saving ? 'not-allowed' : 'pointer', transition: 'all 0.15s ease',
            opacity: saving ? 0.6 : 1, minWidth: 72,
          }}>
            {saving ? 'Saving...' : enabled ? 'Disable' : 'Enable'}
          </button>
        )}
      </div>
    </div>
  );
}

function MinScoreRow({ value, onSave, saving }) {
  const [editing, setEditing] = React.useState(false);
  const [inputVal, setInputVal] = React.useState(String(value));
  React.useEffect(() => { setInputVal(String(value)); }, [value]);
  const handleSave = () => {
    const n = parseInt(inputVal, 10);
    if (isNaN(n) || n < 0 || n > 100) return;
    onSave(n); setEditing(false);
  };
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid var(--color-border)' }}>
      <div>
        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: 3 }}>Minimum Score to Auto-create Incident</div>
        <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>Risk score (0-100) that triggers automatic incident creation.</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {editing ? (
          <>
            <input type="number" min="0" max="100" value={inputVal} onChange={e => setInputVal(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
              autoFocus style={{ width: 64, padding: '5px 8px', textAlign: 'center', border: '1px solid var(--color-coral)', borderRadius: 6, fontSize: '0.9rem', fontWeight: 700, outline: 'none' }} />
            <button onClick={handleSave} disabled={saving} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2E7D32' }}><IconSave size={16} /></button>
            <button onClick={() => setEditing(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}><IconX size={16} /></button>
          </>
        ) : (
          <>
            <span style={{ padding: '4px 14px', borderRadius: 20, fontSize: '0.9rem', fontWeight: 800, background: 'var(--color-light-grey)', color: 'var(--color-navy)' }}>{value}</span>
            <button onClick={() => setEditing(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }} title="Edit"><IconEdit size={15} /></button>
          </>
        )}
      </div>
    </div>
  );
}

function EvalConfigSection({ config, configLoading, isAdmin, onUpdate }) {
  const [saving, setSaving] = React.useState(null);
  const [saveError, setSaveError] = React.useState('');
  const [saveSuccess, setSaveSuccess] = React.useState('');

  const toggle = async (key, currentValue) => {
    setSaving(key);
    setSaveError('');
    try {
      const res = await api.patch('/api/settings/config', { [key]: !currentValue });
      onUpdate(res.data);
      setSaveSuccess('Configuration updated');
      setTimeout(() => setSaveSuccess(''), 2500);
    } catch (err) {
      setSaveError(err?.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(null);
    }
  };

  const saveMinScore = async (val) => {
    setSaving('score');
    try {
      const payload = { 'risk.incident.auto-create-min-score': val };
      const res = await api.patch('/api/settings/config', payload);
      onUpdate(res.data);
      setSaveSuccess('Threshold updated');
      setTimeout(() => setSaveSuccess(''), 2500);
    } catch {
      setSaveError('Failed to save threshold');
    } finally {
      setSaving(null);
    }
  };

  return (
    <SectionCard title="Evaluation Configuration" icon={IconCpu}>
      {!isAdmin && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#FFF8E1', border: '1px solid #FFE082', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: '0.78rem', color: '#795548' }}>
          <IconLock size={14} /> Read-only — only Admins can change evaluation settings.
        </div>
      )}
      {configLoading ? (
        <div style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>Loading…</div>
      ) : config ? (
        <>
          <ToggleRow
            label="Deterministic Rule Engine"
            description="Keyword absence, keyword presence and pattern matching. The core compliance evaluation layer — always recommended."
            enabled={config.evaluation?.deterministicEnabled}
            onToggle={() => toggle('evaluation.deterministic.enabled', config.evaluation?.deterministicEnabled)}
            saving={saving === 'evaluation.deterministic.enabled'}
            isAdmin={isAdmin}
          />
          <ToggleRow
            label="LLM Contextual Evaluation"
            description={config.evaluation?.llmEnabled
              ? 'Active — supplements deterministic rules with contextual AI analysis. Model: ' + (config.evaluation.llmModel || 'configured')
              : 'Disabled — requires LLM_API_KEY environment variable to activate.'}
            enabled={config.evaluation?.llmEnabled}
            onToggle={() => toggle('evaluation.llm.enabled', config.evaluation?.llmEnabled)}
            saving={saving === 'evaluation.llm.enabled'}
            isAdmin={isAdmin}
          />
          <ToggleRow
            label="Auto-create Incident on Critical Violation"
            description="Always create an incident when a CRITICAL severity violation is detected, regardless of the numeric risk score."
            enabled={config.riskScoring?.autoCreateOnCritical}
            onToggle={() => toggle('risk.incident.auto-create-on-critical', config.riskScoring?.autoCreateOnCritical)}
            saving={saving === 'risk.incident.auto-create-on-critical'}
            isAdmin={isAdmin}
          />
          {isAdmin && (
            <MinScoreRow
              value={config.riskScoring?.autoCreateMinScore ?? 20}
              onSave={saveMinScore}
              saving={saving === 'score'}
            />
          )}
          {saveError && (
            <div style={{ color: '#C62828', fontSize: '0.78rem', marginTop: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
              <IconWarning size={14} /> {saveError}
            </div>
          )}
          {saveSuccess && (
            <div style={{ color: '#2E7D32', fontSize: '0.78rem', marginTop: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
              <IconCheckCircle size={14} /> {saveSuccess}
            </div>
          )}
        </>
      ) : (
        <div style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>Configuration unavailable</div>
      )}
    </SectionCard>
  );
}

// â”€â”€ Profile Section â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function ProfileSection({ user, isViewer, onNameUpdate }) {
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState(user?.fullName || '');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameError, setNameError] = useState('');
  const [nameSuccess, setNameSuccess] = useState('');

  const [changingPw, setChangingPw] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, newPw: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const roleBadgeStyle = {
    ADMIN:    { bg: '#FDE8E8', color: '#C62828' },
    REVIEWER: { bg: '#E3F2FD', color: '#1565C0' },
    VIEWER:   { bg: '#F2F3F5', color: '#737986' },
  }[user?.role] || { bg: '#F2F3F5', color: '#737986' };

  const saveName = async () => {
    if (!nameVal.trim()) { setNameError('Name cannot be empty'); return; }
    setNameSaving(true);
    setNameError('');
    try {
      await api.patch('/api/settings/profile/name', { fullName: nameVal.trim() });
      setNameSuccess('Name updated!');
      setEditingName(false);
      onNameUpdate(nameVal.trim());
      setTimeout(() => setNameSuccess(''), 3000);
    } catch (err) {
      setNameError(err?.response?.data?.message || 'Failed to update name');
    } finally {
      setNameSaving(false);
    }
  };

  const savePassword = async () => {
    if (!pwForm.current) { setPwError('Enter your current password'); return; }
    if (pwForm.newPw.length < 8) { setPwError('New password must be at least 8 characters'); return; }
    if (pwForm.newPw !== pwForm.confirm) { setPwError('Passwords do not match'); return; }
    setPwSaving(true);
    setPwError('');
    try {
      await api.post('/api/settings/profile/change-password', {
        currentPassword: pwForm.current,
        newPassword: pwForm.newPw,
      });
      setPwSuccess('Password changed successfully!');
      setChangingPw(false);
      setPwForm({ current: '', newPw: '', confirm: '' });
      setTimeout(() => setPwSuccess(''), 4000);
    } catch (err) {
      setPwError(err?.response?.data?.message || 'Failed to change password');
    } finally {
      setPwSaving(false);
    }
  };

  const pwInput = (key, placeholder) => (
    <div style={{ position: 'relative' }}>
      <input
        type={showPw[key] ? 'text' : 'password'}
        value={pwForm[key]}
        onChange={e => setPwForm(f => ({ ...f, [key]: e.target.value }))}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '9px 40px 9px 12px', boxSizing: 'border-box',
          border: '1px solid var(--color-border)', borderRadius: 8,
          fontSize: '0.875rem', background: '#fff', outline: 'none',
        }}
        onFocus={e => (e.target.style.borderColor = 'var(--color-coral)')}
        onBlur={e => (e.target.style.borderColor = 'var(--color-border)')}
      />
      <button
        type="button"
        onClick={() => setShowPw(s => ({ ...s, [key]: !s[key] }))}
        style={{
          position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
          background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)',
        }}
      >
        {showPw[key] ? <IconEyeOff size={15} /> : <IconEye size={15} />}
      </button>
    </div>
  );

  return (
    <SectionCard title="Profile" icon={User}>
      {/* Name row */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 0', borderBottom: '1px solid var(--color-border)',
      }}>
        <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>Full Name</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {editingName ? (
            <>
              <input
                value={nameVal}
                onChange={e => setNameVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false); }}
                autoFocus
                style={{
                  padding: '5px 10px', border: '1px solid var(--color-coral)',
                  borderRadius: 6, fontSize: '0.875rem', outline: 'none',
                }}
              />
              <button onClick={saveName} disabled={nameSaving} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2E7D32' }}>
                <IconSave size={16} />
              </button>
              <button onClick={() => { setEditingName(false); setNameVal(user?.fullName || ''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}>
                <IconX size={16} />
              </button>
            </>
          ) : (
            <>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)' }}>
                {user?.fullName || 'â€”'}
              </span>
              {!isViewer && (
                <button
                  onClick={() => { setEditingName(true); setNameVal(user?.fullName || ''); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}
                  title="Edit name"
                >
                  <IconEdit size={14} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {nameError && <div style={{ color: '#C62828', fontSize: '0.78rem', padding: '4px 0' }}>{nameError}</div>}
      {nameSuccess && <div style={{ color: '#2E7D32', fontSize: '0.78rem', padding: '4px 0' }}>{nameSuccess}</div>}

      <InfoRow label="Email" value={user?.email} mono />

      {/* Role row */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 0', borderBottom: '1px solid var(--color-border)',
      }}>
        <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>Role</span>
        {user?.role && (
          <span style={{
            fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.5px', padding: '3px 10px', borderRadius: 20,
            background: roleBadgeStyle.bg, color: roleBadgeStyle.color,
          }}>
            {user.role}
          </span>
        )}
      </div>

      {/* Change password */}
      {!isViewer && (
        <div style={{ padding: '12px 0' }}>
          {!changingPw ? (
            <button
              onClick={() => setChangingPw(true)}
              style={{
                padding: '8px 16px', border: '1px solid var(--color-border)',
                borderRadius: 8, background: 'none', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-navy)',
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-coral)'; e.currentTarget.style.color = 'var(--color-coral)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.color = 'var(--color-navy)'; }}
            >
              Change Password
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 0' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-navy)', marginBottom: 2 }}>
                Change Password
              </div>
              {pwInput('current', 'Current password')}
              {pwInput('newPw', 'New password (min 8 characters)')}
              {pwInput('confirm', 'Confirm new password')}
              {pwError && <div style={{ color: '#C62828', fontSize: '0.78rem' }}>{pwError}</div>}
              {pwSuccess && <div style={{ color: '#2E7D32', fontSize: '0.78rem' }}>{pwSuccess}</div>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={savePassword}
                  disabled={pwSaving}
                  style={{
                    padding: '8px 18px', background: pwSaving ? '#ccc' : 'var(--color-coral)',
                    color: '#fff', border: 'none', borderRadius: 8,
                    fontWeight: 600, fontSize: '0.82rem', cursor: pwSaving ? 'not-allowed' : 'pointer',
                  }}
                >
                  {pwSaving ? 'Saving...' : 'Save Password'}
                </button>
                <button
                  onClick={() => { setChangingPw(false); setPwForm({ current: '', newPw: '', confirm: '' }); setPwError(''); }}
                  style={{
                    padding: '8px 18px', background: 'var(--color-light-grey)',
                    border: '1px solid var(--color-border)', borderRadius: 8,
                    fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </SectionCard>
  );
}

// â”€â”€ Main Page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function SettingsPage() {
  const { user, login } = useAuth();
  const { isViewer, isReviewer, isAdmin } = useRole();

  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(false);

  const [config, setConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(true);

  // Local user state so profile edits update the display immediately
  const [localUser, setLocalUser] = useState(user);
  useEffect(() => { setLocalUser(user); }, [user]);

  useEffect(() => {
    api.get('/actuator/health')
      .then(res => setHealth(res.data))
      .catch(() => setHealthError(true))
      .finally(() => setHealthLoading(false));

    api.get('/api/settings/config')
      .then(res => setConfig(res.data))
      .catch(() => {})
      .finally(() => setConfigLoading(false));
  }, []);

  const components = health?.components || {};
  const dbStatus    = components?.db?.status;
  const redisStatus = components?.redis?.status;
  const rabbitStatus = components?.rabbit?.status;
  const diskStatus  = components?.diskSpace?.status;

  const handleNameUpdate = (newName) => {
    setLocalUser(u => ({ ...u, fullName: newName }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease', maxWidth: 760 }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Settings</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Account profile, system health and configuration
        </p>
      </div>

      {/* Role banners */}
      {isViewer && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#FFF8E1', border: '1px solid #FFE082',
          borderRadius: 'var(--radius-sm)', padding: '10px 14px',
          fontSize: '0.82rem', color: '#795548',
        }}>
          <IconLock size={15} style={{ flexShrink: 0 }} />
          Settings are read-only for your role.
        </div>
      )}
      {isReviewer && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#E3F2FD', border: '1px solid #90CAF9',
          borderRadius: 'var(--radius-sm)', padding: '10px 14px',
          fontSize: '0.82rem', color: '#1565C0',
        }}>
          <IconLock size={15} style={{ flexShrink: 0 }} />
          System configuration requires Admin access. You can update your profile below.
        </div>
      )}

      {/* Profile â€” everyone can view, non-viewers can edit */}
      <ProfileSection
        user={localUser}
        isViewer={isViewer}
        onNameUpdate={handleNameUpdate}
      />

      {/* System Health â€” always shown */}
      <SectionCard title="System Health" icon={IconDatabase}>
        {healthLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            <div style={{ width: 16, height: 16, border: '2px solid var(--color-border)', borderTopColor: 'var(--color-coral)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            Loading health status...
          </div>
        ) : healthError ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#E65100', fontSize: '0.875rem' }}>
            <IconWarning size={16} /> Health endpoint unavailable
          </div>
        ) : (
          <>
            <HealthIndicator label="Overall Status" status={health?.status} />
            <HealthIndicator label="PostgreSQL Database" status={dbStatus} />
            <HealthIndicator label="Redis Cache"         status={redisStatus} />
            <HealthIndicator label="RabbitMQ"            status={rabbitStatus} />
            <HealthIndicator label="Disk Space"          status={diskStatus} />
          </>
        )}
      </SectionCard>

            {/* Evaluation Config -- admin can edit, reviewer reads, viewer hidden */}
      {!isViewer && (
        <EvalConfigSection config={config} configLoading={configLoading} isAdmin={isAdmin} onUpdate={setConfig} />
      )}
{/* Risk Thresholds */}
      <SectionCard title="Risk Scoring" icon={Shield}>
        <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', marginBottom: 16, lineHeight: 1.6 }}>
          Violation severity weights and risk classification thresholds used by the evaluation pipeline.
        </p>
        {config ? (
          <>
            {/* Weights */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
                Severity Weights
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                {[
                  { label: 'CRITICAL', value: config.riskScoring?.criticalWeight, color: '#C62828', bg: '#FDE8E8' },
                  { label: 'HIGH',     value: config.riskScoring?.highWeight,     color: '#E65100', bg: '#FFF3E0' },
                  { label: 'MEDIUM',   value: config.riskScoring?.mediumWeight,   color: '#F57F17', bg: '#FFF8E1' },
                  { label: 'LOW',      value: config.riskScoring?.lowWeight,      color: '#2E7D32', bg: '#E8F2E5' },
                ].map(({ label, value, color, bg }) => (
                  <div key={label} style={{ padding: '10px 12px', borderRadius: 8, background: bg, textAlign: 'center' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color }}>{value ?? 'â€”'} pts</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Risk bands */}
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
              Score Bands
            </div>
            {[
              { label: 'Low',      range: '0â€“19',   color: '#2E7D32', bg: '#E8F2E5' },
              { label: 'Medium',   range: '20â€“49',  color: '#E65100', bg: '#FFF3E0' },
              { label: 'High',     range: '50â€“79',  color: '#C62828', bg: '#FDE8E8' },
              { label: 'Critical', range: '80â€“100', color: '#B71C1C', bg: '#FFEBEE' },
            ].map(({ label, range, color, bg }) => (
              <div key={label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0', borderBottom: '1px solid var(--color-border)',
              }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)' }}>{label}</span>
                <span style={{ padding: '3px 12px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700, background: bg, color }}>
                  {range}
                </span>
              </div>
            ))}
          </>
        ) : (
          <>
            {[
              { label: 'Low Risk',      range: '0 â€“ 19',   color: '#2E7D32', bg: 'var(--color-soft-green)' },
              { label: 'Medium Risk',   range: '20 â€“ 49',  color: '#E65100', bg: '#FFF3E0' },
              { label: 'High Risk',     range: '50 â€“ 79',  color: '#C62828', bg: '#FDE8E8' },
              { label: 'Critical Risk', range: '80 â€“ 100', color: '#B71C1C', bg: '#FFEBEE' },
            ].map(item => (
              <div key={item.label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0', borderBottom: '1px solid var(--color-border)',
              }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)' }}>{item.label}</span>
                <span style={{ padding: '3px 12px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700, background: item.bg, color: item.color }}>{item.range}</span>
              </div>
            ))}
          </>
        )}
      </SectionCard>

      {/* Role Permissions â€” admin only */}
      {isAdmin && (
        <SectionCard title="Role Permissions" icon={Lock}>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', marginBottom: 16, lineHeight: 1.6 }}>
            IconDatabase-side access control applied to every API request.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Permission', 'Admin', 'Reviewer', 'Viewer'].map(h => (
                    <th key={h} style={{
                      padding: '8px 12px', textAlign: 'left',
                      fontWeight: 700, color: 'var(--color-muted)',
                      fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.4px',
                      borderBottom: '1px solid var(--color-border)',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['View calls & violations', 'âœ“', 'âœ“', 'âœ“'],
                  ['View incidents',           'âœ“', 'âœ“', 'âœ“'],
                  ['Update incident status',   'âœ“', 'âœ“', 'â€”'],
                  ['Add notes to incidents',   'âœ“', 'âœ“', 'â€”'],
                  ['View policies',            'âœ“', 'âœ“', 'âœ“'],
                  ['Create / edit policies',   'âœ“', 'â€”', 'â€”'],
                  ['Toggle policy on/off',     'âœ“', 'â€”', 'â€”'],
                  ['View audit logs',          'âœ“', 'âœ“', 'â€”'],
                  ['Access settings',          'âœ“', 'âœ“', 'â€”'],
                  ['Run simulations',          'âœ“', 'â€”', 'â€”'],
                ].map(([perm, admin, reviewer, viewer]) => (
                  <tr key={perm} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 500, color: 'var(--color-navy)' }}>{perm}</td>
                    <td style={{ padding: '9px 12px', color: admin === 'âœ“' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{admin}</td>
                    <td style={{ padding: '9px 12px', color: reviewer === 'âœ“' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{reviewer}</td>
                    <td style={{ padding: '9px 12px', color: viewer === 'âœ“' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{viewer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  );
}

