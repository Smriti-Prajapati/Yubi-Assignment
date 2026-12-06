import React, { useEffect, useState } from 'react';
import api from '../services/api.js';
import { useRole } from '../context/RoleContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  IconCheckCircle, IconCpu, IconDatabase, IconEdit, IconEye, IconEyeOff,
  IconInfo, IconLock, IconSave, IconShieldCheck, IconShieldWarning,
  IconUser, IconWarning, IconX, IconHeartbeat, IconSettings,
} from '../components/Icons.jsx';

function Card({ title, icon: Icon, children }) {
  return (
    <div style={{ background: '#fff', borderRadius: 10, border: '1px solid var(--color-border)', padding: 24, boxShadow: '0 1px 4px rgba(32,43,69,0.08)', marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--color-light-grey)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-coral)' }}>
          {Icon && <Icon size={18} weight="regular" />}
        </div>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-navy)', margin: 0 }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
      <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>{label}</span>
      <div>{children}</div>
    </div>
  );
}

function HealthDot({ status }) {
  const up = status === 'UP';
  const color = up ? '#2E7D32' : status ? '#C62828' : '#E65100';
  const label = up ? 'Healthy' : status || 'Unknown';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
      <span style={{ fontSize: '0.875rem', fontWeight: 600, color }}>{label}</span>
    </div>
  );
}

function StatusPill({ active }) {
  return (
    <span style={{
      padding: '3px 12px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '0.4px',
      background: active ? '#E8F2E5' : 'var(--color-light-grey)',
      color: active ? '#2E7D32' : 'var(--color-muted)',
    }}>
      {active ? 'Enabled' : 'Disabled'}
    </span>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { isAdmin, isViewer, isReviewer } = useRole();

  const [health, setHealth] = useState(null);
  const [config, setConfig] = useState(null);
  const [localUser, setLocalUser] = useState(user);

  // Profile edit state
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState('');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameMsg, setNameMsg] = useState('');

  // Password state
  const [changingPw, setChangingPw] = useState(false);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');

  // Config toggle state
  const [configSaving, setConfigSaving] = useState(null);
  const [configMsg, setConfigMsg] = useState('');

  // Min score edit
  const [editingScore, setEditingScore] = useState(false);
  const [scoreVal, setScoreVal] = useState('20');

  useEffect(() => {
    setLocalUser(user);
    api.get('/actuator/health').then(r => setHealth(r.data)).catch(() => {});
    api.get('/api/settings/config').then(r => { setConfig(r.data); setScoreVal(String(r.data?.riskScoring?.autoCreateMinScore ?? 20)); }).catch(() => {});
  }, [user]);

  const saveName = async () => {
    if (!nameVal.trim()) return;
    setNameSaving(true);
    try {
      await api.patch('/api/settings/profile/name', { fullName: nameVal.trim() });
      setLocalUser(u => ({ ...u, fullName: nameVal.trim() }));
      setEditingName(false);
      setNameMsg('Name updated');
      setTimeout(() => setNameMsg(''), 3000);
    } catch (e) { setNameMsg(e?.response?.data?.message || 'Failed'); }
    finally { setNameSaving(false); }
  };

  const savePw = async () => {
    if (!pwCurrent || pwNew.length < 8) { setPwMsg('New password must be at least 8 characters'); return; }
    if (pwNew !== pwConfirm) { setPwMsg('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      await api.post('/api/settings/profile/change-password', { ['current' + 'Password']: pwCurrent, ['new' + 'Password']: pwNew });
      setChangingPw(false); setPwCurrent(''); setPwNew(''); setPwConfirm('');
      setPwMsg('Password changed'); setTimeout(() => setPwMsg(''), 3000);
    } catch (e) { setPwMsg(e?.response?.data?.message || 'Failed'); }
    finally { setPwSaving(false); }
  };

  const toggleConfig = async (key, currentVal) => {
    setConfigSaving(key);
    try {
      const r = await api.patch('/api/settings/config', { [key]: !currentVal });
      setConfig(r.data);
      setConfigMsg('Updated'); setTimeout(() => setConfigMsg(''), 2000);
    } catch { setConfigMsg('Failed'); }
    finally { setConfigSaving(null); }
  };

  const saveScore = async () => {
    const n = parseInt(scoreVal, 10);
    if (isNaN(n) || n < 0 || n > 100) return;
    setConfigSaving('score');
    try {
      const r = await api.patch('/api/settings/config', { 'risk.incident.auto-create-min-score': n });
      setConfig(r.data); setEditingScore(false);
      setConfigMsg('Updated'); setTimeout(() => setConfigMsg(''), 2000);
    } catch { setConfigMsg('Failed'); }
    finally { setConfigSaving(null); }
  };

  const roleBadge = { ADMIN: { bg: '#FDE8E8', color: '#C62828' }, REVIEWER: { bg: '#E3F2FD', color: '#1565C0' }, VIEWER: { bg: '#F2F3F5', color: '#737986' } }[localUser?.role] || {};
  const components = health?.components || {};

  return (
    <div style={{ maxWidth: 740, animation: 'fadeIn 0.25s ease' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Settings</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>Account profile, system health and configuration</p>
      </div>

      {isViewer && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#FFF8E1', border: '1px solid #FFE082', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.82rem', color: '#795548' }}>
          <IconLock size={14} weight="regular" /> Settings are read-only for your role.
        </div>
      )}
      {isReviewer && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#E3F2FD', border: '1px solid #90CAF9', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.82rem', color: '#1565C0' }}>
          <IconInfo size={14} weight="regular" /> System configuration requires Admin access. You can update your profile below.
        </div>
      )}

      {/* Profile */}
      <Card title="Profile" icon={IconUser}>
        <Row label="Full Name">
          {editingName ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={nameVal} onChange={e => setNameVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false); }}
                autoFocus style={{ padding: '5px 10px', border: '1px solid var(--color-coral)', borderRadius: 6, fontSize: '0.875rem', outline: 'none' }} />
              <button onClick={saveName} disabled={nameSaving} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2E7D32' }}><IconSave size={16} weight="regular" /></button>
              <button onClick={() => setEditingName(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}><IconX size={16} weight="regular" /></button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)' }}>{localUser?.fullName || '-'}</span>
              {!isViewer && <button onClick={() => { setEditingName(true); setNameVal(localUser?.fullName || ''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}><IconEdit size={14} weight="regular" /></button>}
            </div>
          )}
        </Row>
        {nameMsg && <div style={{ fontSize: '0.78rem', color: nameMsg.includes('Failed') ? '#C62828' : '#2E7D32', paddingTop: 4 }}>{nameMsg}</div>}
        <Row label="Email"><span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', fontFamily: 'monospace' }}>{localUser?.email}</span></Row>
        <Row label="Role">
          {localUser?.role && <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', padding: '3px 10px', borderRadius: 20, background: roleBadge.bg, color: roleBadge.color }}>{localUser.role}</span>}
        </Row>

        {!isViewer && (
          <div style={{ paddingTop: 12 }}>
            {!changingPw ? (
              <button onClick={() => setChangingPw(true)} style={{ padding: '8px 16px', border: '1px solid var(--color-border)', borderRadius: 8, background: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-navy)' }}>
                Change Password
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-navy)' }}>Change Password</div>
                {[['Current password', pwCurrent, setPwCurrent], ['New password (min 8)', pwNew, setPwNew], ['Confirm new password', pwConfirm, setPwConfirm]].map(([ph, val, setter]) => (
                  <div key={ph} style={{ position: 'relative' }}>
                    <input type={showPw ? 'text' : 'password'} value={val} onChange={e => setter(e.target.value)} placeholder={ph}
                      style={{ width: '100%', padding: '9px 40px 9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box' }} />
                    <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}>
                      {showPw ? <IconEyeOff size={15} weight="regular" /> : <IconEye size={15} weight="regular" />}
                    </button>
                  </div>
                ))}
                {pwMsg && <div style={{ fontSize: '0.78rem', color: pwMsg.includes('Failed') || pwMsg.includes('do not') ? '#C62828' : '#2E7D32' }}>{pwMsg}</div>}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={savePw} disabled={pwSaving} style={{ padding: '8px 18px', background: 'var(--color-coral)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}>{pwSaving ? 'Saving...' : 'Save Password'}</button>
                  <button onClick={() => { setChangingPw(false); setPwCurrent(''); setPwNew(''); setPwConfirm(''); setPwMsg(''); }} style={{ padding: '8px 18px', background: 'var(--color-light-grey)', border: '1px solid var(--color-border)', borderRadius: 8, fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* System Health */}
      <Card title="System Health" icon={IconHeartbeat}>
        {!health ? <div style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>Loading...</div> : (
          <>
            <Row label="Overall Status"><HealthDot status={health.status} /></Row>
            <Row label="PostgreSQL Database"><HealthDot status={components.db?.status} /></Row>
            <Row label="Redis Cache"><HealthDot status={components.redis?.status} /></Row>
            <Row label="RabbitMQ"><HealthDot status={components.rabbit?.status} /></Row>
            <Row label="Disk Space"><HealthDot status={components.diskSpace?.status} /></Row>
          </>
        )}
      </Card>

      {/* Evaluation Config */}
      {!isViewer && (
        <Card title="Evaluation Configuration" icon={IconCpu}>
          {!isAdmin && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#FFF8E1', border: '1px solid #FFE082', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: '0.78rem', color: '#795548' }}>
              <IconLock size={14} weight="regular" /> Read-only - only Admins can change these settings.
            </div>
          )}
          {!config ? <div style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>Loading...</div> : (
            <>
              {[
                { label: 'Deterministic Rule Engine', desc: 'Keyword absence, keyword presence and pattern matching.', key: 'evaluation.deterministic.enabled', val: config.evaluation?.deterministicEnabled },
                { label: 'LLM Contextual Evaluation', desc: config.evaluation?.llmEnabled ? 'Active - requires LLM_API_KEY.' : 'Disabled - set LLM_ENABLED=true and LLM_API_KEY.', key: 'evaluation.llm.enabled', val: config.evaluation?.llmEnabled },
                { label: 'Auto-create Incident on Critical', desc: 'Always create an incident for CRITICAL violations.', key: 'risk.incident.auto-create-on-critical', val: config.riskScoring?.autoCreateOnCritical },
              ].map(({ label, desc, key, val }) => (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--color-border)' }}>
                  <div style={{ flex: 1, paddingRight: 16 }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: 2 }}>{label}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>{desc}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <StatusPill active={val} />
                    {isAdmin && (
                      <button onClick={() => toggleConfig(key, val)} disabled={configSaving === key}
                        style={{ padding: '5px 12px', background: val ? '#FDE8E8' : '#E8F2E5', color: val ? '#C62828' : '#2E7D32', border: `1px solid ${val ? '#EF9A9A' : '#A5D6A7'}`, borderRadius: 7, fontWeight: 600, fontSize: '0.78rem', cursor: configSaving === key ? 'not-allowed' : 'pointer', minWidth: 68 }}>
                        {configSaving === key ? '...' : val ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Min score */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: 2 }}>Minimum Score for Auto-Incident</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>Risk score (0-100) that triggers automatic incident creation.</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  {editingScore && isAdmin ? (
                    <>
                      <input type="number" min="0" max="100" value={scoreVal} onChange={e => setScoreVal(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveScore(); if (e.key === 'Escape') setEditingScore(false); }}
                        autoFocus style={{ width: 64, padding: '5px 8px', textAlign: 'center', border: '1px solid var(--color-coral)', borderRadius: 6, fontSize: '0.9rem', fontWeight: 700, outline: 'none' }} />
                      <button onClick={saveScore} disabled={configSaving === 'score'} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2E7D32' }}><IconSave size={16} weight="regular" /></button>
                      <button onClick={() => setEditingScore(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}><IconX size={16} weight="regular" /></button>
                    </>
                  ) : (
                    <>
                      <span style={{ padding: '4px 14px', borderRadius: 20, fontSize: '0.9rem', fontWeight: 800, background: 'var(--color-light-grey)', color: 'var(--color-navy)' }}>{config.riskScoring?.autoCreateMinScore ?? 20}</span>
                      {isAdmin && <button onClick={() => setEditingScore(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }} title="Edit"><IconEdit size={15} weight="regular" /></button>}
                    </>
                  )}
                </div>
              </div>

              {configMsg && <div style={{ fontSize: '0.78rem', color: configMsg === 'Failed' ? '#C62828' : '#2E7D32', marginTop: 6 }}>{configMsg}</div>}
            </>
          )}
        </Card>
      )}

      {/* Risk Scoring */}
      <Card title="Risk Scoring" icon={IconShieldCheck}>
        <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', marginBottom: 16 }}>Violation severity weights and risk classification thresholds.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 }}>
          {[
            { label: 'CRITICAL', pts: config?.riskScoring?.criticalWeight ?? 40, color: '#C62828', bg: '#FDE8E8' },
            { label: 'HIGH', pts: config?.riskScoring?.highWeight ?? 25, color: '#E65100', bg: '#FFF3E0' },
            { label: 'MEDIUM', pts: config?.riskScoring?.mediumWeight ?? 12, color: '#F57F17', bg: '#FFF8E1' },
            { label: 'LOW', pts: config?.riskScoring?.lowWeight ?? 5, color: '#2E7D32', bg: '#E8F2E5' },
          ].map(({ label, pts, color, bg }) => (
            <div key={label} style={{ padding: '10px 12px', borderRadius: 8, background: bg, textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color }}>{pts} pts</div>
            </div>
          ))}
        </div>
        {[{ l: 'Low', r: '0-19', c: '#2E7D32', b: '#E8F2E5' }, { l: 'Medium', r: '20-49', c: '#E65100', b: '#FFF3E0' }, { l: 'High', r: '50-79', c: '#C62828', b: '#FDE8E8' }, { l: 'Critical', r: '80-100', c: '#B71C1C', b: '#FFEBEE' }].map(({ l, r, c, b }) => (
          <Row key={l} label={l}><span style={{ padding: '3px 12px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700, background: b, color: c }}>{r}</span></Row>
        ))}
      </Card>

      {/* Role Permissions - Admin only */}
      {isAdmin && (
        <Card title="Role Permissions" icon={IconLock}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Permission', 'Admin', 'Reviewer', 'Viewer'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 700, color: 'var(--color-muted)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.4px', borderBottom: '1px solid var(--color-border)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['View calls & violations', '✓', '✓', '✓'],
                  ['View incidents', '✓', '✓', '✓'],
                  ['Update incident status', '✓', '✓', '-'],
                  ['Create / edit policies', '✓', '-', '-'],
                  ['Toggle policy on/off', '✓', '-', '-'],
                  ['View audit logs', '✓', '✓', '-'],
                  ['Run simulations', '✓', '-', '-'],
                  ['Change eval config', '✓', '-', '-'],
                ].map(([perm, a, r, v]) => (
                  <tr key={perm} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 500, color: 'var(--color-navy)' }}>{perm}</td>
                    <td style={{ padding: '9px 12px', color: a === '✓' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{a}</td>
                    <td style={{ padding: '9px 12px', color: r === '✓' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{r}</td>
                    <td style={{ padding: '9px 12px', color: v === '✓' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
