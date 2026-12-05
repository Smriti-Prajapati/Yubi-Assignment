import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api.js';
import SeverityBadge from '../components/SeverityBadge.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { useRole } from '../context/RoleContext.jsx';
import { IconX, IconCaretDown, IconCheckCircle, IconPlus } from '../components/Icons.jsx';
const SEVERITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const EMPTY_FORM = { code: '', name: '', description: '', severity: 'MEDIUM', ruleType: 'LLM', ruleContent: '', enabled: true };

function CreatePolicyModal({ onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code || !form.name) { setError('Code and name are required.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/policies', form);
      onCreated(res.data);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create policy.');
    } finally {
      setLoading(false);
    }
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-navy)' }}>{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => set(key, e.target.value)}
        placeholder={placeholder}
        style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff' }}
      />
    </div>
  );

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: '#fff', borderRadius: 'var(--radius-lg)', width: 480, padding: 28, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', animation: 'fadeIn 0.2s ease', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Create Policy</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}><IconX size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {field('Policy Code *', 'code', 'text', 'e.g. POL-001')}
          {field('Policy Name *', 'name', 'text', 'e.g. No Pressure Selling')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Description</label>
            <textarea
              value={form.description}
              onChange={e => set('description', e.target.value)}
              rows={3}
              placeholder="Policy descriptionâ€¦"
              style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', resize: 'vertical', fontFamily: 'var(--font-sans)' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Severity</label>
              <select value={form.severity} onChange={e => set('severity', e.target.value)} style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff' }}>
                {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Rule Type</label>
              <select value={form.ruleType} onChange={e => set('ruleType', e.target.value)} style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff' }}>
                <option value="LLM">LLM</option>
                <option value="REGEX">Regex</option>
                <option value="KEYWORD">Keyword</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Rule Content</label>
            <textarea
              value={form.ruleContent}
              onChange={e => set('ruleContent', e.target.value)}
              rows={3}
              placeholder="Rule definition or promptâ€¦"
              style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', resize: 'vertical', fontFamily: 'var(--font-sans)' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" id="enabled" checked={form.enabled} onChange={e => set('enabled', e.target.checked)} />
            <label htmlFor="enabled" style={{ fontSize: '0.875rem', cursor: 'pointer' }}>Enabled</label>
          </div>
          {error && <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '8px 12px', fontSize: '0.82rem' }}>{error}</div>}
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, padding: '10px', background: 'var(--color-light-grey)', border: '1px solid var(--color-border)', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={loading} style={{ flex: 1, padding: '10px', background: loading ? '#ccc' : 'var(--color-coral)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Creatingâ€¦' : 'Create Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function VersionsRow({ policyId }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/api/policies/${policyId}/versions`)
      .then(res => setVersions(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [policyId]);

  return (
    <tr>
      <td colSpan={7} style={{ padding: '0 16px 16px 32px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-cream)' }}>
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Version History</div>
          {loading ? <LoadingSkeleton rows={2} cols={3} /> : versions.length === 0 ? (
            <span style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>No version history</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {versions.map((v, i) => (
                <div key={v.id || i} style={{ display: 'flex', gap: 16, fontSize: '0.82rem', alignItems: 'center', padding: '6px 12px', background: '#fff', borderRadius: 6, border: '1px solid var(--color-border)' }}>
                  <span style={{ fontWeight: 700, color: 'var(--color-coral)' }}>v{v.version || v.versionNumber || i + 1}</span>
                  <span style={{ color: 'var(--color-muted)' }}>{v.createdAt ? new Date(v.createdAt).toLocaleDateString() : 'â€”'}</span>
                  <span style={{ color: 'var(--color-navy)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.ruleContent || v.description || 'â€”'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function PoliciesPage() {
  const { isAdmin } = useRole();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const fetchPolicies = useCallback(() => {
    setLoading(true);
    api.get('/api/policies')
      .then(res => {
        const data = res.data;
        setPolicies(data?.content || (Array.isArray(data) ? data : []));
      })
      .catch(() => setError('Failed to load policies.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchPolicies(); }, [fetchPolicies]);

  const handleToggle = async (policy) => {
    setTogglingId(policy.id);
    try {
      await api.patch(`/api/policies/${policy.id}/status`, null, {
        params: { enabled: !policy.enabled }
      });
      setPolicies(prev => prev.map(p =>
        p.id === policy.id ? { ...p, enabled: !p.enabled } : p
      ));
    } catch (err) {
      console.error('Toggle failed:', err?.response?.data || err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreated = (newPolicy) => {
    setPolicies(prev => [newPolicy, ...prev]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Policies</h1>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            {policies.length > 0 ? `${policies.length} policies configured` : 'Compliance policy management'}
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowCreate(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 18px', background: 'var(--color-coral)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-coral-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-coral)')}
          >
            <IconPlus size={16} /> New Policy
          </button>
        )}
      </div>

      {!isAdmin && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#FFF8E1', border: '1px solid #FFE082',
          borderRadius: 8, padding: '10px 14px',
          fontSize: '0.82rem', color: '#795548',
        }}>
          Read-only view â€” contact Admin to modify policies
        </div>
      )}

      {error && <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '10px 14px', fontSize: '0.85rem' }}>{error}</div>}

      <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', overflow: 'hidden', boxShadow: '0 1px 4px var(--color-shadow)' }}>
        {loading ? (
          <div style={{ padding: 16 }}><LoadingSkeleton rows={6} cols={6} /></div>
        ) : policies.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>No policies configured</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Code', 'Name', 'Severity', 'Rule Type', 'Status', 'Version', isAdmin ? 'Actions' : ''].filter(Boolean).map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--color-border)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {policies.map((policy, i) => (
                  <React.Fragment key={policy.id}>
                    <tr
                      style={{ borderBottom: expandedId === policy.id ? 'none' : (i < policies.length - 1 ? '1px solid var(--color-border)' : 'none'), transition: 'background var(--transition)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-coral)' }}>
                        {policy.code}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 600 }}>
                        {policy.name}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <SeverityBadge severity={policy.defaultSeverity || policy.severity} />
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                        {(() => {
                          const labels = {
                            keyword_absence:  'Keyword Absence',
                            keyword_presence: 'Keyword Presence',
                            pattern_match:    'Pattern Match',
                          };
                          if (policy.detectionConfig) {
                            try {
                              const cfg = typeof policy.detectionConfig === 'string'
                                ? JSON.parse(policy.detectionConfig)
                                : policy.detectionConfig;
                              if (cfg?.type && labels[cfg.type]) return labels[cfg.type];
                            } catch {}
                          }
                          return policy.ruleType || 'â€”';
                        })()}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          padding: '2px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 600,
                          background: policy.enabled ? 'var(--color-soft-green)' : 'var(--color-light-grey)',
                          color: policy.enabled ? '#2E7D32' : 'var(--color-muted)',
                        }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: policy.enabled ? '#2E7D32' : 'var(--color-muted)' }} />
                          {policy.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                        v{policy.currentVersion || policy.version || '1'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          {isAdmin && (
                            <button
                              onClick={() => handleToggle(policy)}
                              disabled={togglingId === policy.id}
                              title={policy.enabled ? 'Disable' : 'Enable'}
                              style={{
                                display: 'flex', alignItems: 'center', gap: 4,
                                padding: '5px 10px', border: '1px solid var(--color-border)', borderRadius: 8,
                                background: 'none', cursor: togglingId === policy.id ? 'not-allowed' : 'pointer',
                                fontSize: '0.78rem', fontWeight: 600,
                                color: policy.enabled ? '#E65100' : '#2E7D32',
                                transition: 'all var(--transition)',
                              }}
                            >
                              {policy.enabled ? <IconX size={14} /> : <IconCheckCircle size={14} />}
                              {policy.enabled ? 'Disable' : 'Enable'}
                            </button>
                          )}
                          <button
                            onClick={() => setExpandedId(id => id === policy.id ? null : policy.id)}
                            style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', border: '1px solid var(--color-border)', borderRadius: 8, background: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-muted)' }}
                          >
                            Versions {expandedId === policy.id ? <IconCaretDown size={13} /> : <IconCaretDown size={13} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedId === policy.id && <VersionsRow policyId={policy.id} />}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && <CreatePolicyModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />}
    </div>
  );
}

