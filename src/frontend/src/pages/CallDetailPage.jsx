import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { IconCaretDown, IconTimer, IconArrowLeft, IconX } from '../components/Icons.jsx';
function MetaItem({ icon: Icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
      <div style={{
        width: 32, height: 32, borderRadius: 8,
        background: 'var(--color-light-grey)', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        color: 'var(--color-muted)', flexShrink: 0,
      }}>
        <Icon size={15} />
      </div>
      <div>
        <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 2 }}>
          {label}
        </div>
        <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-navy)' }}>
          {value || 'â€”'}
        </div>
      </div>
    </div>
  );
}

function RiskGauge({ score }) {
  const n = Number(score) || 0;
  const pct = Math.min(100, Math.max(0, n));
  const color = pct > 50 ? '#C62828' : pct > 20 ? '#E65100' : '#2E7D32';
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg width={110} height={110} viewBox="0 0 110 110">
        <circle cx={55} cy={55} r={42} fill="none" stroke="var(--color-light-grey)" weight="regular" />
        <circle
          cx={55} cy={55} r={42} fill="none"
          stroke={color} weight="regular"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 55 55)"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
        <text x={55} y={55} textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={700} fill={color}>
          {n}
        </text>
        <text x={55} y={72} textAnchor="middle" fontSize={9} fill="var(--color-muted)">
          RISK
        </text>
      </svg>
      <span style={{ fontSize: '0.78rem', color, fontWeight: 600 }}>
        {pct > 50 ? 'High Risk' : pct > 20 ? 'Medium Risk' : 'Low Risk'}
      </span>
    </div>
  );
}

function TranscriptTurn({ turn }) {
  const isAgent = (turn.speaker || '').toUpperCase() === 'AGENT';
  return (
    <div style={{
      display: 'flex',
      flexDirection: isAgent ? 'row' : 'row-reverse',
      gap: 10, marginBottom: 16,
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
        background: isAgent ? 'var(--color-coral)' : 'var(--color-navy)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontSize: '0.72rem', fontWeight: 700,
      }}>
        {isAgent ? 'A' : 'C'}
      </div>
      <div style={{
        maxWidth: '72%',
        background: isAgent ? 'var(--color-light-grey)' : '#E3F2FD',
        borderRadius: isAgent ? '4px 12px 12px 12px' : '12px 4px 12px 12px',
        padding: '10px 14px',
      }}>
        <div style={{ fontSize: '0.68rem', fontWeight: 700, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--color-muted)' }}>
          {turn.speaker || (isAgent ? 'Agent' : 'Customer')}
          {turn.startTime !== undefined && (
            <span style={{ marginLeft: 8, fontWeight: 400 }}>{turn.startTime}s</span>
          )}
        </div>
        <div style={{ fontSize: '0.875rem', color: 'var(--color-navy)', lineHeight: 1.6 }}>
          {turn.text || turn.content || ''}
        </div>
      </div>
    </div>
  );
}

function ViolationCard({ violation }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div style={{
      border: '1px solid var(--color-border)', borderRadius: 10,
      overflow: 'hidden', marginBottom: 10,
    }}>
      <div
        onClick={() => setExpanded(v => !v)}
        style={{
          padding: '12px 16px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: '#fff', transition: 'background var(--transition)',
        }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
        onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <SeverityBadge severity={violation.severity} />
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {violation.policyCode || violation.type || `Violation #${violation.id}`}
          </span>
        </div>
        {expanded ? <IconCaretDown size={16} style={{ color: 'var(--color-muted)', flexShrink: 0 }} /> : <IconCaretDown size={16} style={{ color: 'var(--color-muted)', flexShrink: 0 }} />}
      </div>
      {expanded && (
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--color-border)', background: 'var(--color-cream)' }}>
          {violation.evidence && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 6 }}>Evidence</div>
              <div style={{
                background: '#fff9e6', border: '1px solid #ffe082',
                borderRadius: 6, padding: '10px 12px',
                fontSize: '0.85rem', color: 'var(--color-navy)', lineHeight: 1.6,
              }}>
                <span style={{ background: '#FFE57F', borderRadius: 3, padding: '0 2px' }}>
                  {violation.evidence}
                </span>
              </div>
            </div>
          )}
          {violation.explanation && (
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 6 }}>Explanation</div>
              <p style={{ fontSize: '0.85rem', color: 'var(--color-navy)', lineHeight: 1.6, margin: 0 }}>
                {violation.explanation}
              </p>
            </div>
          )}
          {violation.confidence !== undefined && (
            <div style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--color-muted)' }}>
              Confidence: <strong>{Math.round(violation.confidence * 100)}%</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CallDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [call, setCall] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/api/calls/${id}`),
      api.get(`/api/calls/${id}/evaluations`).catch(() => ({ data: [] })),
    ])
      .then(([callRes, evalRes]) => {
        setCall(callRes.data);
        const evData = evalRes.data;
        setEvaluations(Array.isArray(evData) ? evData : evData?.content || []);
      })
      .catch(() => setError('Failed to load call details.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <LoadingSkeleton variant="card-single" />
        <LoadingSkeleton rows={6} cols={3} />
      </div>
    );
  }

  if (error || !call) {
    return (
      <div>
        <button onClick={() => navigate('/calls')} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-coral)', fontWeight: 600, marginBottom: 16, fontSize: '0.875rem' }}>
          <IconArrowLeft size={15} /> Back to Calls
        </button>
        <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: 20 }}>
          {error || 'Call not found'}
        </div>
      </div>
    );
  }

  const transcript = call.conversation?.turns || call.turns || call.transcript || [];
  const violations = call.violations || evaluations.flatMap(e => e.violations || []);
  const latestEval = evaluations[0] || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease', maxWidth: 1100 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={() => navigate('/calls')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: '1px solid var(--color-border)', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', color: 'var(--color-navy)', fontSize: '0.875rem', fontWeight: 500 }}
        >
          <IconArrowLeft size={14} /> Back
        </button>
        <h1 style={{ fontSize: '1.2rem', fontWeight: 700, flex: 1 }}>
          Call Detail
          <span style={{ marginLeft: 10, fontSize: '0.85rem', fontFamily: 'monospace', color: 'var(--color-muted)', fontWeight: 400 }}>
            #{String(call.externalCallId || call.id || '').slice(-12)}
          </span>
        </h1>
        <StatusBadge status={call.status} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        {/* Metadata */}
        <div style={{
          gridColumn: 'span 2',
          background: '#fff', borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)', padding: 20,
          boxShadow: '0 1px 4px var(--color-shadow)',
        }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 20 }}>Call Metadata</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <MetaItem icon={User}     label="Agent ID"      value={call.agentId} />
            <MetaItem icon={Phone}    label="Customer ID"   value={call.customerId} />
            <MetaItem icon={IconTimer}    label="Duration"      value={call.durationSeconds ? `${Math.floor(call.durationSeconds/60)}m ${call.durationSeconds%60}s` : null} />
            <MetaItem icon={IconTimer} label="Timestamp"     value={call.timestamp ? new Date(call.timestamp).toLocaleString() : null} />
          </div>
          {call.channel && (
            <div style={{ marginTop: 12, fontSize: '0.85rem', color: 'var(--color-muted)' }}>
              Channel: <strong style={{ color: 'var(--color-navy)' }}>{call.channel}</strong>
            </div>
          )}
        </div>

        {/* Risk gauge */}
        <div style={{
          background: '#fff', borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)', padding: 20,
          boxShadow: '0 1px 4px var(--color-shadow)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 16 }}>Risk Score</h3>
          <RiskGauge score={call.riskScore ?? latestEval?.riskScore} />
        </div>
      </div>

      {/* Violations */}
      {violations.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', padding: 20, boxShadow: '0 1px 4px var(--color-shadow)' }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 16 }}>
            Violations <span style={{ color: 'var(--color-coral)', marginLeft: 6 }}>{violations.length}</span>
          </h3>
          {violations.map((v, i) => <ViolationCard key={v.id || i} violation={v} />)}
        </div>
      )}

      {/* Transcript */}
      {transcript.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', padding: 20, boxShadow: '0 1px 4px var(--color-shadow)' }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 20 }}>Transcript</h3>
          <div style={{ maxHeight: 480, overflowY: 'auto', paddingRight: 4 }}>
            {transcript.map((turn, i) => <TranscriptTurn key={i} turn={turn} />)}
          </div>
        </div>
      )}

      {/* Evaluation history */}
      {evaluations.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', padding: 20, boxShadow: '0 1px 4px var(--color-shadow)' }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 16 }}>Evaluation History</h3>
          <div style={{ position: 'relative', paddingLeft: 20 }}>
            <div style={{ position: 'absolute', left: 7, top: 8, bottom: 8, width: 2, background: 'var(--color-border)' }} />
            {evaluations.map((ev, i) => (
              <div key={ev.id || i} style={{ position: 'relative', marginBottom: 20 }}>
                <div style={{
                  position: 'absolute', left: -20, top: 4,
                  width: 10, height: 10, borderRadius: '50%',
                  background: ev.status === 'COMPLETED' ? '#2E7D32' : ev.status === 'FAILED' ? '#C62828' : 'var(--color-coral)',
                  border: '2px solid #fff', boxShadow: '0 0 0 2px var(--color-border)',
                }} />
                <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginBottom: 4 }}>
                  {ev.evaluatedAt ? new Date(ev.evaluatedAt).toLocaleString() : `Evaluation ${i + 1}`}
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <StatusBadge status={ev.status} />
                  {ev.riskScore !== undefined && (
                    <span style={{ fontSize: '0.82rem', color: 'var(--color-navy)' }}>
                      Risk: <strong>{ev.riskScore}</strong>
                    </span>
                  )}
                  {ev.evaluatorType && (
                    <span style={{ fontSize: '0.78rem', background: 'var(--color-light-grey)', padding: '2px 8px', borderRadius: 20, color: 'var(--color-muted)' }}>
                      {ev.evaluatorType}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

