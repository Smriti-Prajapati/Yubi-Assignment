import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { IconArrowLeft, IconCaretRight, IconFilter, IconSearch, IconSync, IconX } from '../components/Icons.jsx';
const STATUS_OPTIONS  = ['', 'PENDING', 'QUEUED', 'EVALUATING', 'COMPLETED', 'FAILED'];
const SEVERITY_OPTIONS = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const SCENARIOS       = ['MISSELLING', 'PRESSURE_TACTICS', 'UNDISCLOSED_FEES', 'REGULATORY_BREACH', 'INAPPROPRIATE_ADVICE'];
const PAGE_SIZE = 15;

function RiskScore({ score }) {
  const n = Number(score);
  if (isNaN(n)) return <span style={{ color: 'var(--color-muted)' }}>â€”</span>;
  const color = n > 50 ? '#C62828' : n > 20 ? '#E65100' : '#2E7D32';
  return (
    <span style={{ fontWeight: 700, color, fontSize: '0.9rem' }}>
      {n}
    </span>
  );
}

function SimulateModal({ onClose, onSubmit }) {
  const [scenario, setScenario] = useState(SCENARIOS[0]);
  const [agentId, setAgentId] = useState('agent-001');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/simulation/calls', { scenario, agentId });
      setResult(res.data);
      onSubmit && onSubmit(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Simulation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: '#fff', borderRadius: 'var(--radius-lg)', padding: 28,
        width: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', animation: 'fadeIn 0.2s ease',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Simulate Call</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}>
            <IconX size={18} />
          </button>
        </div>

        {result ? (
          <div>
            <div style={{ background: 'var(--color-soft-green)', color: '#2E7D32', borderRadius: 8, padding: 14, marginBottom: 16, fontSize: '0.875rem' }}>
              Call simulated successfully! ID: <strong>{result.id || result.callId || 'â€”'}</strong>
            </div>
            <button
              onClick={onClose}
              style={{ width: '100%', padding: '10px', background: 'var(--color-coral)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Scenario</label>
              <select
                value={scenario}
                onChange={e => setScenario(e.target.value)}
                style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff' }}
              >
                {SCENARIOS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Agent ID</label>
              <input
                value={agentId}
                onChange={e => setAgentId(e.target.value)}
                style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem' }}
              />
            </div>
            {error && (
              <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '8px 12px', fontSize: '0.82rem' }}>
                {error}
              </div>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={onClose} style={{ flex: 1, padding: '10px', background: 'var(--color-light-grey)', border: '1px solid var(--color-border)', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit" disabled={loading} style={{ flex: 1, padding: '10px', background: 'var(--color-coral)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}>
                {loading ? 'Simulating...' : 'Run Simulation'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function CallsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [showSimulate, setShowSimulate] = useState(false);

  // When the URL search param changes (e.g. from navbar search), update the input
  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearch(q);
    setPage(0);
  }, [searchParams.get('search')]);

  const fetchCalls = useCallback(() => {
    setLoading(true);
    const params = { page, size: PAGE_SIZE };
    if (statusFilter) params.status = statusFilter;
    if (severityFilter) params.severity = severityFilter;
    if (search) params.agentId = search;

    api.get('/api/calls', { params })
      .then(res => {
        const data = res.data;
        if (data?.content) {
          setCalls(data.content);
          setTotalPages(data.totalPages || 0);
          setTotalElements(data.totalElements || 0);
        } else if (Array.isArray(data)) {
          setCalls(data);
          setTotalPages(1);
          setTotalElements(data.length);
        }
      })
      .catch(() => setError('Failed to load calls.'))
      .finally(() => setLoading(false));
  }, [page, statusFilter, severityFilter, search]);

  useEffect(() => { fetchCalls(); }, [fetchCalls]);

  const canSimulate = user?.role === 'ADMIN' || user?.role === 'REVIEWER';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Call Monitoring</h1>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            {totalElements > 0 ? `${totalElements} calls found` : 'Monitor ingested call recordings'}
          </p>
        </div>
        {canSimulate && (
          <button
            onClick={() => setShowSimulate(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '9px 18px', background: 'var(--color-coral)', color: '#fff',
              border: 'none', borderRadius: 'var(--radius-sm)', fontWeight: 600,
              fontSize: '0.875rem', cursor: 'pointer', transition: 'background var(--transition)',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-coral-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-coral)')}
          >
            <IconSync size={15} /> Simulate Call
          </button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <IconSearch size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted)' }} />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            placeholder="Search by agent ID..."
            style={{
              width: '100%', paddingLeft: 32, paddingRight: 12, paddingTop: 9, paddingBottom: 9,
              border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
              fontSize: '0.875rem', background: '#fff', color: 'var(--color-navy)',
            }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(0); }}
          style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', background: '#fff', minWidth: 130 }}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.filter(Boolean).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={severityFilter}
          onChange={e => { setSeverityFilter(e.target.value); setPage(0); }}
          style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', background: '#fff', minWidth: 130 }}
        >
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.filter(Boolean).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && (
        <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '10px 14px', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', overflow: 'hidden', boxShadow: '0 1px 4px var(--color-shadow)' }}>
        {loading ? (
          <div style={{ padding: 16 }}><LoadingSkeleton rows={8} cols={8} /></div>
        ) : calls.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            No calls found matching your filters
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Call ID', 'Agent', 'Timestamp', 'Duration', 'Status', 'Risk Score', 'Violations', 'Severity'].map(h => (
                    <th key={h} style={{
                      padding: '10px 16px', textAlign: 'left',
                      fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)',
                      textTransform: 'uppercase', letterSpacing: '0.5px',
                      borderBottom: '1px solid var(--color-border)', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {calls.map((call, i) => (
                  <tr
                    key={call.id}
                    onClick={() => navigate(`/calls/${call.id}`)}
                    style={{
                      borderBottom: i < calls.length - 1 ? '1px solid var(--color-border)' : 'none',
                      cursor: 'pointer', transition: 'background var(--transition)',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--color-coral)' }}>
                      {String(call.externalCallId || call.id || '').slice(-10)}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 500 }}>
                      {call.agentId || 'â€”'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                      {call.timestamp || call.createdAt
                        ? new Date(call.timestamp || call.createdAt).toLocaleString()
                        : 'â€”'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                      {call.durationSeconds ? `${Math.floor(call.durationSeconds / 60)}m ${call.durationSeconds % 60}s` : 'â€”'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <StatusBadge status={call.status} />
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <RiskScore score={call.riskScore} />
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', textAlign: 'center' }}>
                      {call.violationCount ?? call.violations?.length ?? 0}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {call.maxSeverity
                        ? <SeverityBadge severity={call.maxSeverity} />
                        : (call.violationCount === 0 || call.violations?.length === 0)
                          ? <SeverityBadge severity="CLEAN" />
                          : <span style={{ color: 'var(--color-muted)', fontSize: '0.8rem' }}>â€”</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '7px 14px', border: '1px solid var(--color-border)',
              borderRadius: 8, background: page === 0 ? 'var(--color-light-grey)' : '#fff',
              color: page === 0 ? 'var(--color-muted)' : 'var(--color-navy)',
              cursor: page === 0 ? 'not-allowed' : 'pointer', fontSize: '0.85rem',
            }}
          >
            <IconArrowLeft size={15} /> Prev
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '7px 14px', border: '1px solid var(--color-border)',
              borderRadius: 8, background: page >= totalPages - 1 ? 'var(--color-light-grey)' : '#fff',
              color: page >= totalPages - 1 ? 'var(--color-muted)' : 'var(--color-navy)',
              cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', fontSize: '0.85rem',
            }}
          >
            Next <IconCaretRight size={15} />
          </button>
        </div>
      )}

      {showSimulate && (
        <SimulateModal
          onClose={() => setShowSimulate(false)}
          onSubmit={() => { setShowSimulate(false); fetchCalls(); }}
        />
      )}
    </div>
  );
}

