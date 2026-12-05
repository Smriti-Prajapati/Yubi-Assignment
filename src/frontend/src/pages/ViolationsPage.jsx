import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api.js';
import SeverityBadge from '../components/SeverityBadge.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { useNavigate } from 'react-router-dom';
import { IconArrowLeft, IconCaretDown, IconCaretRight, IconFilter, IconSearch } from '../components/Icons.jsx';
const SEVERITY_OPTIONS = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const PAGE_SIZE = 20;

function ExpandableRow({ violation, isExpanded, onToggle }) {
  return (
    <>
      <tr
        style={{
          borderBottom: isExpanded ? 'none' : '1px solid var(--color-border)',
          cursor: 'pointer', transition: 'background var(--transition)',
          background: isExpanded ? 'var(--color-cream)' : 'transparent',
        }}
        onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.background = 'var(--color-light-grey)'; }}
        onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.background = 'transparent'; }}
        onClick={onToggle}
      >
        <td style={{ padding: '12px 16px' }}>
          <SeverityBadge severity={violation.severity} />
        </td>
        <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)' }}>
          {violation.policyCode || violation.type || `Violation #${violation.id}`}
        </td>
        <td style={{ padding: '12px 16px', fontSize: '0.82rem', color: 'var(--color-muted)', maxWidth: 220 }}>
          {(() => {
            const text = violation.evidenceText || violation.evidence || '';
            if (!text) return <span>â€”</span>;
            const truncated = text.length > 120 ? text.slice(0, 120) + '...' : text;
            return <code style={{ fontFamily: 'inherit', fontStyle: 'italic', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{truncated}</code>;
          })()}
        </td>
        <td style={{ padding: '12px 16px', fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--color-coral)' }}>
          {violation.callId ? String(violation.callId).slice(-10) : 'â€”'}
        </td>
        <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
          {violation.detectedAt || violation.createdAt
            ? new Date(violation.detectedAt || violation.createdAt).toLocaleString()
            : 'â€”'}
        </td>
        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
          {isExpanded
            ? <IconCaretDown size={15} style={{ color: 'var(--color-muted)' }} />
            : <IconCaretDown size={15} style={{ color: 'var(--color-muted)' }} />}
        </td>
      </tr>
      {isExpanded && (
        <tr>
          <td colSpan={6} style={{ padding: '0 16px 16px 16px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-cream)' }}>
            <div style={{
              background: '#fff9e6', border: '1px solid #ffe082',
              borderRadius: 8, padding: '12px 16px', marginTop: 8,
            }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 8 }}>
                Full Evidence
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-navy)', lineHeight: 1.65, margin: 0 }}>
                {violation.evidenceText || violation.evidence || 'No evidence text available.'}
              </p>
              {violation.explanation && (
                <>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginTop: 12, marginBottom: 6 }}>
                    Explanation
                  </div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--color-navy)', lineHeight: 1.65, margin: 0 }}>
                    {violation.explanation}
                  </p>
                </>
              )}
              {violation.confidence !== undefined && (
                <div style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                  Confidence: <strong>{Math.round(violation.confidence * 100)}%</strong>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function ViolationsPage() {
  const navigate = useNavigate();
  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [policyFilter, setPolicyFilter] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const fetchViolations = useCallback(() => {
    setLoading(true);
    const params = { page, size: PAGE_SIZE };
    if (severityFilter) params.severity = severityFilter;
    if (policyFilter) params.policyCode = policyFilter;

    api.get('/api/violations', { params })
      .then(res => {
        const data = res.data;
        const content = data?.content || (Array.isArray(data) ? data : []);
        setViolations(content);
        setTotalPages(data?.totalPages || 1);
        setTotalElements(data?.totalElements || content.length);
      })
      .catch(() => setError('Failed to load violations.'))
      .finally(() => setLoading(false));
  }, [page, severityFilter, policyFilter]);

  useEffect(() => { fetchViolations(); }, [fetchViolations]);

  const filtered = search
    ? violations.filter(v =>
        (v.policyCode || '').toLowerCase().includes(search.toLowerCase()) ||
        (v.evidence || '').toLowerCase().includes(search.toLowerCase()))
    : violations;

  const policyOptions = [...new Set(violations.map(v => v.policyCode).filter(Boolean))];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease' }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Violations</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          {totalElements > 0 ? `${totalElements} violations detected` : 'Policy violations detected during call analysis'}
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <IconSearch size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search evidence or policy..."
            style={{
              width: '100%', paddingLeft: 32, paddingRight: 12, paddingTop: 9, paddingBottom: 9,
              border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
              fontSize: '0.875rem', background: '#fff',
            }}
          />
        </div>
        <select
          value={severityFilter}
          onChange={e => { setSeverityFilter(e.target.value); setPage(0); }}
          style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff', minWidth: 130 }}
        >
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.filter(Boolean).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {policyOptions.length > 0 && (
          <select
            value={policyFilter}
            onChange={e => { setPolicyFilter(e.target.value); setPage(0); }}
            style={{ padding: '9px 12px', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: '0.875rem', background: '#fff', minWidth: 160 }}
          >
            <option value="">All Policies</option>
            {policyOptions.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        )}
      </div>

      {error && (
        <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '10px 14px', fontSize: '0.85rem' }}>{error}</div>
      )}

      <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', overflow: 'hidden', boxShadow: '0 1px 4px var(--color-shadow)' }}>
        {loading ? (
          <div style={{ padding: 16 }}><LoadingSkeleton rows={8} cols={5} /></div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            No violations found
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Severity', 'Policy', 'Evidence Preview', 'Call ID', 'Detected At', ''].map(h => (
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
                {filtered.map(v => (
                  <ExpandableRow
                    key={v.id}
                    violation={v}
                    isExpanded={expandedId === v.id}
                    onToggle={() => setExpandedId(id => id === v.id ? null : v.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 14px', border: '1px solid var(--color-border)', borderRadius: 8, background: page === 0 ? 'var(--color-light-grey)' : '#fff', color: page === 0 ? 'var(--color-muted)' : 'var(--color-navy)', cursor: page === 0 ? 'not-allowed' : 'pointer', fontSize: '0.85rem' }}
          >
            <IconArrowLeft size={15} /> Prev
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>Page {page + 1} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 14px', border: '1px solid var(--color-border)', borderRadius: 8, background: page >= totalPages - 1 ? 'var(--color-light-grey)' : '#fff', color: page >= totalPages - 1 ? 'var(--color-muted)' : 'var(--color-navy)', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', fontSize: '0.85rem' }}
          >
            Next <IconCaretRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

