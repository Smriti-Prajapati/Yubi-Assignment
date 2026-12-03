import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const ROUTE_LABELS = {
  '/':          'Dashboard',
  '/calls':     'Call Monitoring',
  '/violations':'Violations',
  '/incidents': 'Incidents',
  '/policies':  'Policies',
  '/agents':    'Agent Performance',
  '/audit':     'Audit Logs',
  '/settings':  'Settings',
};

function getBreadcrumbs(pathname) {
  const crumbs = [{ label: 'Echo', path: '/' }];
  const label = ROUTE_LABELS[pathname];
  if (label && pathname !== '/') {
    crumbs.push({ label, path: pathname });
  } else if (pathname.startsWith('/calls/')) {
    crumbs.push({ label: 'Call Monitoring', path: '/calls' });
    crumbs.push({ label: 'Call Detail', path: pathname });
  }
  return crumbs;
}

function RoleBadge({ role }) {
  const colors = {
    ADMIN:    { bg: '#FDE8E8', color: '#C62828' },
    REVIEWER: { bg: '#E3F2FD', color: '#1565C0' },
    VIEWER:   { bg: '#F2F3F5', color: '#737986' },
  };
  const c = colors[role] || colors.VIEWER;
  return (
    <span
      style={{
        fontSize: '0.65rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        padding: '2px 8px',
        borderRadius: 20,
        background: c.bg,
        color: c.color,
      }}
    >
      {role}
    </span>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [alertCount, setAlertCount] = useState(0);
  const crumbs = getBreadcrumbs(location.pathname);

  useEffect(() => {
    api.get('/api/incidents?status=OPEN&size=1')
      .then(res => {
        const data = res.data;
        const count = data?.totalElements ?? data?.content?.length ?? 0;
        setAlertCount(count);
      })
      .catch(() => {});
  }, [location.pathname]);

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : (user?.email?.[0] || 'U').toUpperCase();

  return (
    <header
      style={{
        height: 56,
        background: 'var(--color-navy)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
        gap: 16,
        flexShrink: 0,
      }}
    >
      {/* Breadcrumbs */}
      <nav style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
        {crumbs.map((crumb, i) => (
          <React.Fragment key={crumb.path}>
            {i > 0 && (
              <ChevronRight size={14} style={{ color: 'rgba(255,255,255,0.3)', flexShrink: 0 }} />
            )}
            <span
              style={{
                fontSize: '0.82rem',
                color: i === crumbs.length - 1 ? '#fff' : 'rgba(255,255,255,0.5)',
                fontWeight: i === crumbs.length - 1 ? 600 : 400,
              }}
            >
              {crumb.label}
            </span>
          </React.Fragment>
        ))}
      </nav>

      {/* Notifications bell */}
      <button
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'rgba(255,255,255,0.7)',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          padding: 6,
          borderRadius: 8,
          transition: 'background var(--transition)',
        }}
        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'none')}
        title="Open incidents"
      >
        <Bell size={19} />
        {alertCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 2,
              right: 2,
              width: 16,
              height: 16,
              borderRadius: '50%',
              background: 'var(--color-coral)',
              color: '#fff',
              fontSize: '0.6rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1,
            }}
          >
            {alertCount > 99 ? '99+' : alertCount}
          </span>
        )}
      </button>

      {/* User info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: 'var(--color-coral)',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.78rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {initials}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#fff', lineHeight: 1.2 }}>
            {user?.name || user?.email || 'User'}
          </span>
          {user?.role && <RoleBadge role={user.role} />}
        </div>
      </div>
    </header>
  );
}
