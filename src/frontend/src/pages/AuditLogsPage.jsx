import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api.js';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { IconArrowLeft, IconCaretDown, IconCaretRight, IconFilter } from '../components/Icons.jsx';
const PAGE_SIZE = 25;

const ACTION_COLORS = {
  CREATE: { bg: 'var(--color-soft-green)', color: '#2E7D32' },
  UPDATE: { bg: '#E3F2FD', color: '#1565C0' },
  DELETE: { bg: '#FDE8E8', color: '#C62828' },
  LOGIN:  { bg: 'var(--color-light-grey)', color: 'var(--color-muted)' },
  LOGOUT: { bg: 'var(--color-light-grey)', color: 'var(--color-muted)' },
  EVALUATE: { bg: '#FFF3E0', color: '#E65100' },
};

function ActionBadge({ action }) {
  const key = (action || '').toUpperCase().split('_')[0];
  const c = ACTION_COLORS[key] || { bg: 'var(--color-light-grey)', color: 'var(--color-muted)' };
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 20,
      fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.4px', textTransform: 'uppercase',
      background: c.bg, color: c.color, whiteSpace: 'nowrap',
    }}>
      {action || '--'}
    </span>
  );
}

function DetailsRow({ details }) {
  if (!details) return null;
  let rendered;
  try {
    const obj = typeof details === 'string' ? JSON.parse(details) : details;
    rendered = JSON.stringify(obj, null, 2);
  } catch {
    rendered = String(details);
  }
  return (
    <tr>
      <td colSpan={6} style={{ padding: '0 16px 14px 32px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-cream)' }}>
        <pre style={{
          marginTop: 8, padding: '10px 14px', background: '#fff',
          border: '1px solid var(--color-border)', borderRadius: 8,
          fontSize: '0.78rem', color: 'var(--color-navy)', overflowX: 'auto',
          fontFamily: 'monospace', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-all',
        }}>
          {rendered}
        </pre>
      </td>
    </tr>
  );
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [actionFilter, setActionFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  // All known action types — pre-defined so filter works immediately
  const ACTION_OPTIONS = [
    'USER_LOGIN',
    'CALL_INGESTED',
    'EVALUATION_STARTED',
    'EVALUATION_COMPLETED',
    'INCIDENT_CREATED',
    'INCIDENT_STATUS_CHANGED',
    'POLICY_UPDATED',
  ];

  const fetchLogs = useCallback(() => {
    setLoading(true);
    const params = { page, size: PAGE_SIZE };
    if (actionFilter) params.action = actionFilter;
    if (dateFrom) params.from = dateFrom;
    if (dateTo) params.to = dateTo;

    api.get('/api/audit-logs', { params })
      .then(res => {
        const data = res.data;
        const content = data?.content || (Array.isArray(data) ? data : []);
        setLogs(content);
        setTotalPages(data?.totalPages || 1);
        setTotalElements(data?.totalElements || content.length);
      })
      .catch(() => setError('Failed to load audit logs.'))
      .finally(() => setLoading(false));
  }, [page, actionFilter, dateFrom, dateTo]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease' }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Audit Logs</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          {totalElements > 0 ? `${totalElements} log entries` : 'System activity and change history'}
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <select
          value={actionFilter}
          onChange={e => { setActionFilter(e.target.value); setPage(0); }}
          style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff', minWidth: 160 }}
        >
          <option value="">All Actions</option>
          {ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: '0.82rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>From:</label>
          <input
            type="date"
            value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(0); }}
            style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff' }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: '0.82rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>To:</label>
          <input
            type="date"
            value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(0); }}
            style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff' }}
          />
        </div>
        {(actionFilter || dateFrom || dateTo) && (
          <button
            onClick={() => { setActionFilter(''); setDateFrom(''); setDateTo(''); setPage(0); }}
            style={{ padding: '8px 14px', background: 'var(--color-light-grey)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.82rem', cursor: 'pointer', color: 'var(--color-navy)' }}
          >
            Clear
          </button>
        )}
      </div>

      {error && <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '10px 14px', fontSize: '0.85rem' }}>{error}</div>}

      <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', overflow: 'hidden', boxShadow: '0 1px 4px var(--color-shadow)' }}>
        {loading ? (
          <div style={{ padding: 16 }}><LoadingSkeleton rows={10} cols={5} /></div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>No audit logs found</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Timestamp', 'Action', 'User', 'Resource Type', 'Resource ID', ''].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--color-border)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => (
                  <React.Fragment key={log.id || i}>
                    <tr
                      style={{ borderBottom: expandedId === (log.id || i) ? 'none' : (i < logs.length - 1 ? '1px solid var(--color-border)' : 'none'), cursor: 'pointer', transition: 'background var(--transition)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      onClick={() => setExpandedId(id => id === (log.id || i) ? null : (log.id || i))}
                    >
                      <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                        {log.timestamp || log.createdAt
                          ? new Date(log.timestamp || log.createdAt).toLocaleString()
                          : '--'}
                      </td>
                      <td style={{ padding: '12px 16px' }}><ActionBadge action={log.action} /></td>
                      <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-navy)' }}>
                        {log.username || log.userId || log.performedBy || '--'}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                        {log.resourceType || log.entityType || '--'}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--color-coral)' }}>
                        {log.resourceId || log.entityId
                          ? String(log.resourceId || log.entityId).slice(-10)
                          : '--'}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        {log.details
                          ? (expandedId === (log.id || i)
                            ? <IconCaretDown size={14} style={{ color: 'var(--color-muted)' }} />
                            : <IconCaretDown size={14} style={{ color: 'var(--color-muted)' }} />)
                          : null}
                      </td>
                    </tr>
                    {expandedId === (log.id || i) && <DetailsRow details={log.details} />}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 14px', border: '1px solid var(--color-border)', borderRadius: 8, background: page === 0 ? 'var(--color-light-grey)' : '#fff', color: page === 0 ? 'var(--color-muted)' : 'var(--color-navy)', cursor: page === 0 ? 'not-allowed' : 'pointer', fontSize: '0.85rem' }}>
            <IconArrowLeft size={15} /> Prev
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>Page {page + 1} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 14px', border: '1px solid var(--color-border)', borderRadius: 8, background: page >= totalPages - 1 ? 'var(--color-light-grey)' : '#fff', color: page >= totalPages - 1 ? 'var(--color-muted)' : 'var(--color-navy)', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', fontSize: '0.85rem' }}>
            Next <IconCaretRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

