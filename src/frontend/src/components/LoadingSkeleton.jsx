import React from 'react';

const shimmerStyle = {
  background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
  backgroundSize: '200% 100%',
  animation: 'shimmer 1.4s infinite',
  borderRadius: 6,
};

// Inject shimmer keyframes once
if (typeof document !== 'undefined') {
  const id = 'echo-shimmer-style';
  if (!document.getElementById(id)) {
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`;
    document.head.appendChild(style);
  }
}

function SkeletonBlock({ width = '100%', height = 16, style = {} }) {
  return (
    <div
      style={{
        ...shimmerStyle,
        width,
        height,
        ...style,
      }}
    />
  );
}

function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div style={{ width: '100%' }}>
      {/* Header */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 12,
          padding: '12px 16px',
          borderBottom: '2px solid var(--color-border)',
          marginBottom: 4,
        }}
      >
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonBlock key={i} height={14} width="60%" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: 12,
            padding: '14px 16px',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          {Array.from({ length: cols }).map((_, c) => (
            <SkeletonBlock key={c} height={14} width={c === 0 ? '80%' : '65%'} />
          ))}
        </div>
      ))}
    </div>
  );
}

function CardSkeleton() {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 'var(--radius-md)',
        padding: 20,
        boxShadow: '0 1px 4px var(--color-shadow)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <SkeletonBlock width="45%" height={14} />
        <SkeletonBlock width={36} height={36} style={{ borderRadius: '50%' }} />
      </div>
      <SkeletonBlock width="60%" height={28} />
      <SkeletonBlock width="40%" height={12} />
    </div>
  );
}

function CardGridSkeleton({ count = 4 }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: 16,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export default function LoadingSkeleton({ rows = 5, cols = 5, variant = 'table', count = 4 }) {
  if (variant === 'card') return <CardGridSkeleton count={count} />;
  if (variant === 'card-single') return <CardSkeleton />;
  return <TableSkeleton rows={rows} cols={cols} />;
}

export { SkeletonBlock, TableSkeleton, CardSkeleton, CardGridSkeleton };
