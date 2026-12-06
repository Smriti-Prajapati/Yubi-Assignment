import React from 'react';

const CONFIG = {
  // Incident statuses
  OPEN:            { label: 'Open',           bg: '#FDE8E8', color: '#C62828' },
  UNDER_REVIEW:    { label: 'Under Review',   bg: '#E3F2FD', color: '#1565C0' },
  RESOLVED:        { label: 'Resolved',       bg: '#E8F2E5', color: '#2E7D32' },
  FALSE_POSITIVE:  { label: 'False Positive', bg: '#F2F3F5', color: '#737986' },
  // Call statuses
  PENDING:         { label: 'Pending',        bg: '#F2F3F5', color: '#737986' },
  QUEUED:          { label: 'Queued',         bg: '#FFF3E0', color: '#E65100' },
  EVALUATING:      { label: 'Evaluating',     bg: '#E3F2FD', color: '#1565C0' },
  COMPLETED:       { label: 'Completed',      bg: '#E8F2E5', color: '#2E7D32' },
  FAILED:          { label: 'Failed',         bg: '#FDE8E8', color: '#C62828' },
};

export default function StatusBadge({ status }) {
  const key = (status || '').toUpperCase();
  const cfg = CONFIG[key] || { label: status || '-', bg: '#F2F3F5', color: '#737986' };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 10px',
        borderRadius: 20,
        fontSize: '0.72rem',
        fontWeight: 600,
        letterSpacing: '0.4px',
        textTransform: 'uppercase',
        background: cfg.bg,
        color: cfg.color,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.label}
    </span>
  );
}
