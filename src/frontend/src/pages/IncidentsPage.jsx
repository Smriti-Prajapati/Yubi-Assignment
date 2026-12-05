import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api.js';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { useRole } from '../context/RoleContext.jsx';
import { IconTimer, IconX, IconCaretRight, IconArrowLeft, IconHistory } from '../components/Icons.jsx';
const PAGE_SIZE = 15;
const STATUS_TRANSITIONS = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'FALSE_POSITIVE'];

function IncidentDetailModal({ incident, onClose, onStatusUpdate, canUpdate }) {
  const [status, setStatus] = useState(incident.status);
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    api.get(`/api/incidents/${incident.id}/history`)
      .then(res => setHistory(Array.isArray(res.data) ? res.data : res.data?.content || []))
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }, [incident.id]);

  const handleStatusUpdate = async () => {
    setUpdating(true);
    setUpdateError('');
    try {
      await api.patch(`/api/incidents/${incident.id}/status`, { status, notes });
      onStatusUpdate(incident.id, status);
      onClose();
    } catch (err) {
      setUpdateError(err?.response?.data?.message || 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: '#fff', borderRadius: 'var(--radius-lg)', width: 560, maxHeight: '85vh',
        display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        animation: 'fadeIn 0.2s ease',
      }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0 }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 6 }}>
              {incident.title || incident.description || `Incident #${incident.id}`}
            </h3>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)', padding: 2 }}>
            <IconX size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {/* Details */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
            {[
              ['Call ID', incident.callId ? String(incident.callId).slice(-10) : 'â€”'],
              ['Assigned To', incident.assignedTo || 'â€”'],
              ['Created', incident.createdAt ? new Date(incident.createdAt).toLocaleString() : 'â€”'],
              ['Updated', incident.updatedAt ? new Date(incident.updatedAt).toLocaleString() : 'â€”'],
            ].map(([label, value]) => (
              <div key={label}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--color-navy)', fontWeight: 500 }}>{value}</div>
              </div>
            ))}
          </div>

          {incident.description && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 6 }}>Description</div>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-navy)', lineHeight: 1.65, margin: 0 }}>{incident.description}</p>
            </div>
          )}

          {/* Status update */}
          {canUpdate && (
            <div style={{ background: 'var(--color-light-grey)', borderRadius: 10, padding: 16, marginBottom: 20 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 12 }}>Update Status</div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                {STATUS_TRANSITIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => setStatus(s)}
                    style={{
                      padding: '5px 12px', borderRadius: 20,
                      border: `1px solid ${status === s ? 'var(--color-coral)' : 'var(--color-border)'}`,
                      background: status === s ? 'var(--color-coral)' : '#fff',
                      color: status === s ? '#fff' : 'var(--color-navy)',
                      fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                      transition: 'all var(--transition)',
                    }}
                  >
                    {s.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Add notes (optional)â€¦"
                rows={2}
                style={{
                  width: '100%', padding: '8px 12px', border: '1px solid var(--color-border)',
                  borderRadius: 8, fontSize: '0.875rem', resize: 'vertical',
                  fontFamily: 'var(--font-sans)', background: '#fff',
                }}
              />
              {updateError && (
                <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 6, padding: '8px 12px', fontSize: '0.82rem', marginTop: 8 }}>{updateError}</div>
              )}
              <button
                onClick={handleStatusUpdate}
                disabled={updating || status === incident.status}
                style={{
                  marginTop: 10, padding: '9px 18px',
                  background: (updating || status === incident.status) ? '#ccc' : 'var(--color-coral)',
                  color: '#fff', border: 'none', borderRadius: 8,
                  fontWeight: 600, cursor: (updating || status === incident.status) ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                }}
              >
                {updating ? 'Updatingâ€¦' : 'Save Status'}
              </button>
            </div>
          )}

          {/* History timeline */}
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 12 }}>History</div>
            {loadingHistory ? (
              <LoadingSkeleton rows={3} cols={2} />
            ) : history.length === 0 ? (
              <div style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>No history available</div>
            ) : (
              <div style={{ position: 'relative', paddingLeft: 20 }}>
                <div style={{ position: 'absolute', left: 7, top: 8, bottom: 8, width: 2, background: 'var(--color-border)' }} />
                {history.map((h, i) => (
                  <div key={h.id || i} style={{ position: 'relative', marginBottom: 16 }}>
                    <div style={{
                      position: 'absolute', left: -20, top: 4,
                      width: 10, height: 10, borderRadius: '50%',
                      background: 'var(--color-coral)', border: '2px solid #fff', boxShadow: '0 0 0 2px var(--color-border)',
                    }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <IconTimer size={12} style={{ color: 'var(--color-muted)' }} />
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
                        {h.changedAt ? new Date(h.changedAt).toLocaleString() : 'â€”'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--color-navy)' }}>
                      {h.previousStatus && (
                        <span style={{ color: 'var(--color-muted)' }}>{h.previousStatus} â†’ </span>
                      )}
                      <strong>{h.newStatus || h.action}</strong>
                      {h.changedBy && <span style={{ color: 'var(--color-muted)', marginLeft: 6 }}>by {h.changedBy}</span>}
                    </div>
                    {h.notes && <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', margin: '4px 0 0', lineHeight: 1.5 }}>{h.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function IncidentsPage() {
  const { isViewer, canEdit } = useRole();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('open');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [selected, setSelected] = useState(null);

  const canUpdate = canEdit;

  const fetchIncidents = useCallback(() => {
    setLoading(true);
    const params = { page, size: PAGE_SIZE };
    if (tab === 'open') params.status = 'OPEN';

    api.get('/api/incidents', { params })
      .then(res => {
        const data = res.data;
        const content = data?.content || (Array.isArray(data) ? data : []);
        setIncidents(content);
        setTotalPages(data?.totalPages || 1);
        setTotalElements(data?.totalElements || content.length);
      })
      .catch(() => setError('Failed to load incidents.'))
      .finally(() => setLoading(false));
  }, [page, tab]);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);

  const handleStatusUpdate = (id, newStatus) => {
    setIncidents(prev => prev.map(inc => inc.id === id ? { ...inc, status: newStatus } : inc));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease' }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Incidents</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          {totalElements > 0 ? `${totalElements} incidents` : 'Compliance incidents requiring review'}
        </p>
      </div>

      {isViewer && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#FFF8E1', border: '1px solid #FFE082',
          borderRadius: 8, padding: '10px 14px',
          fontSize: '0.82rem', color: '#795548',
        }}>
          Read-only â€” you can view incidents but cannot update status or add notes.
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '2px solid var(--color-border)' }}>
        {[{ key: 'open', label: 'Open Incidents' }, { key: 'all', label: 'All Incidents' }].map(t => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setPage(0); }}
            style={{
              padding: '10px 20px', background: 'none', border: 'none',
              cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600,
              color: tab === t.key ? 'var(--color-coral)' : 'var(--color-muted)',
              borderBottom: `2px solid ${tab === t.key ? 'var(--color-coral)' : 'transparent'}`,
              marginBottom: -2, transition: 'color var(--transition)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '10px 14px', fontSize: '0.85rem' }}>{error}</div>
      )}

      <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', overflow: 'hidden', boxShadow: '0 1px 4px var(--color-shadow)' }}>
        {loading ? (
          <div style={{ padding: 16 }}><LoadingSkeleton rows={8} cols={6} /></div>
        ) : incidents.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            {tab === 'open' ? 'No open incidents â€” nice!' : 'No incidents found'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Title', 'Severity', 'Status', 'Call ID', 'Assigned To', 'Created', ''].map(h => (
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
                {incidents.map((inc, i) => (
                  <tr
                    key={inc.id}
                    style={{
                      borderBottom: i < incidents.length - 1 ? '1px solid var(--color-border)' : 'none',
                      transition: 'background var(--transition)',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 600, maxWidth: 220 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                        {inc.title || inc.description || `Incident #${inc.id}`}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}><SeverityBadge severity={inc.severity} /></td>
                    <td style={{ padding: '12px 16px' }}><StatusBadge status={inc.status} /></td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--color-coral)' }}>
                      {inc.callId ? String(inc.callId).slice(-10) : 'â€”'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                      {inc.assignedTo || 'â€”'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                      {inc.createdAt ? new Date(inc.createdAt).toLocaleDateString() : 'â€”'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <button
                        onClick={() => setSelected(inc)}
                        style={{
                          padding: '5px 12px', background: 'none',
                          border: '1px solid var(--color-border)', borderRadius: 8,
                          fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                          color: 'var(--color-navy)', transition: 'all var(--transition)',
                          whiteSpace: 'nowrap',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-coral)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'var(--color-coral)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--color-navy)'; e.currentTarget.style.borderColor = 'var(--color-border)'; }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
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

      {selected && (
        <IncidentDetailModal
          incident={selected}
          onClose={() => setSelected(null)}
          onStatusUpdate={handleStatusUpdate}
          canUpdate={canUpdate}
        />
      )}
    </div>
  );
}

