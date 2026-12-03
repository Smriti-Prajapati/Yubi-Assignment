import React, { useEffect, useRef, useState } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (typeof target !== 'number' || isNaN(target)) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const animate = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease out
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return value;
}

export default function StatCard({ title, value, subtitle, icon: Icon, color, trend }) {
  const isNumeric = typeof value === 'number' && !isNaN(value);
  const displayRaw = isNumeric ? value : parseFloat(String(value));
  const counted = useCountUp(isNaN(displayRaw) ? 0 : displayRaw, 900);

  const displayValue = isNaN(displayRaw)
    ? (value ?? '—')
    : (String(value).includes('%') ? `${counted}%` : counted);

  const trendColor =
    trend === 'up' ? '#2E7D32' : trend === 'down' ? '#C62828' : 'var(--color-muted)';
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 'var(--radius-md)',
        padding: '20px 22px',
        boxShadow: '0 1px 4px var(--color-shadow)',
        border: '1px solid var(--color-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        transition: 'box-shadow var(--transition)',
        cursor: 'default',
        animation: 'fadeIn 0.3s ease forwards',
      }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 4px 16px var(--color-shadow-md)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 1px 4px var(--color-shadow)')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span
          style={{
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--color-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.6px',
          }}
        >
          {title}
        </span>
        {Icon && (
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: color ? `${color}20` : 'var(--color-light-grey)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: color || 'var(--color-muted)',
              flexShrink: 0,
            }}
          >
            <Icon size={18} />
          </span>
        )}
      </div>

      <div
        style={{
          fontSize: '1.9rem',
          fontWeight: 700,
          color: 'var(--color-navy)',
          lineHeight: 1.1,
          letterSpacing: '-0.5px',
        }}
      >
        {displayValue}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 18 }}>
        {trend && (
          <TrendIcon
            size={14}
            style={{ color: trendColor, flexShrink: 0 }}
          />
        )}
        {subtitle && (
          <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
