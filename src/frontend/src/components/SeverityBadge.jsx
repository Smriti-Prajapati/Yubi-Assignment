import React from 'react';

const CONFIG = {
  CRITICAL: { label: 'Critical', dotColor: '#C62828', badgeClass: 'badge-critical' },
  HIGH:     { label: 'High',     dotColor: '#E65100', badgeClass: 'badge-high' },
  MEDIUM:   { label: 'Medium',   dotColor: '#F57F17', badgeClass: 'badge-medium' },
  LOW:      { label: 'Low',      dotColor: '#2E7D32', badgeClass: 'badge-low' },
};

export default function SeverityBadge({ severity }) {
  const key = (severity || '').toUpperCase();
  const cfg = CONFIG[key] || { label: severity || '-', dotColor: '#737986', badgeClass: '' };

  return (
    <span className={`badge ${cfg.badgeClass}`}>
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          backgroundColor: cfg.dotColor,
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
      {cfg.label}
    </span>
  );
}
