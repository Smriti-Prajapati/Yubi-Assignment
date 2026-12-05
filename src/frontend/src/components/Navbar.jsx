import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import { IconBell, IconCaretDown, IconCaretRight, IconCheckAll, IconInfo, IconSearch, IconSettings, IconShieldWarning, IconSignOut, IconUserCircle, IconWarning, IconX } from '../components/Icons.jsx';
const ROUTE_LABELS = {
  '/':           'Dashboard',
  '/calls':      'Call Monitoring',
  '/violations': 'Violations',
  '/incidents':  'Incidents',
  '/policies':   'Policies',
  '/agents':     'Agent Performance',
  '/audit':      'Audit Logs',
  '/settings':   'Settings',
};

function getBreadcrumbs(pathname) {
  const crumbs = [{ label: 'Echo', path: '/' }];
  const label = ROUTE_LABELS[pathname];
  if (label && pathname !== '/') crumbs.push({ label, path: pathname });
  else if (pathname.startsWith('/calls/')) {
    crumbs.push({ label: 'Call Monitoring', path: '/calls' });
    crumbs.push({ label: 'Call Detail', path: pathname });
  }
  return crumbs;
}

function RolePill({ role }) {
  const map = {
    ADMIN:    { bg: 'rgba(238,96,71,0.15)', color: '#EE6047' },
    REVIEWER: { bg: 'rgba(21,101,192,0.12)', color: '#1565C0' },
    VIEWER:   { bg: 'rgba(115,121,134,0.15)', color: '#737986' },
  };
  const s = map[role] || map.VIEWER;
  return (
    <span style={{
      fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.6px',
      textTransform: 'uppercase', padding: '2px 7px', borderRadius: 20,
      background: s.bg, color: s.color,
    }}>
      {role}
    </span>
  );
}

/* â”€â”€ Notification Panel â”€â”€ */
function NotifPanel({ incidents, onClose, onMarkAll }) {
  const panelRef = useRef(null);

  useEffect(() => {
    function handler(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) onClose();
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const severityIcon = sev => {
    if (sev === 'CRITICAL') return <IconShieldWarning size={14} style={{ color: '#C62828' }} />;
    if (sev === 'HIGH') return <IconWarning size={14} style={{ color: '#E65100' }} />;
    return <IconInfo size={14} style={{ color: '#1565C0' }} />;
  };

  const timeAgo = ts => {
    if (!ts) return '';
    const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div ref={panelRef} style={{
      position: 'absolute', top: 46, right: 0, width: 340,
      background: '#fff', borderRadius: 12, border: '1px solid var(--color-border)',
      boxShadow: '0 8px 32px rgba(32,43,69,0.16)', zIndex: 200, overflow: 'hidden',
      animation: 'fadeIn 0.15s ease',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 16px 12px', borderBottom: '1px solid var(--color-border)',
      }}>
        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-navy)' }}>
          Notifications
        </span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {incidents.length > 0 && (
            <button onClick={onMarkAll} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--color-coral)', fontSize: '0.75rem', fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: 4, padding: '2px 0',
            }}>
              <IconCheckAll size={13} />
              Mark all read
            </button>
          )}
          <button onClick={onClose} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--color-muted)', display: 'flex', alignItems: 'center', padding: 2,
          }}>
            <IconX size={15} />
          </button>
        </div>
      </div>

      {/* Items */}
      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
        {incidents.length === 0 ? (
          <div style={{
            padding: '32px 16px', textAlign: 'center',
            color: 'var(--color-muted)', fontSize: '0.85rem',
          }}>
            <IconBell size={28} style={{ marginBottom: 8, opacity: 0.3 }} />
            <div>No new notifications</div>
          </div>
        ) : (
          incidents.map((inc, i) => (
            <div key={inc.id || i} style={{
              display: 'flex', gap: 10, padding: '12px 16px',
              borderBottom: i < incidents.length - 1 ? '1px solid var(--color-light-grey)' : 'none',
              background: i === 0 ? 'rgba(238,96,71,0.03)' : 'transparent',
              cursor: 'pointer', transition: 'background 0.15s',
            }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
              onMouseLeave={e => (e.currentTarget.style.background = i === 0 ? 'rgba(238,96,71,0.03)' : 'transparent')}
            >
              <div style={{
                width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                background: inc.severity === 'CRITICAL' ? '#FDE8E8'
                  : inc.severity === 'HIGH' ? '#FFF3E0' : '#E3F2FD',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {severityIcon(inc.severity)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-navy)',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {inc.title || `Incident #${inc.id}`}
                </div>
                <div style={{
                  fontSize: '0.72rem', color: 'var(--color-muted)', marginTop: 2,
                  display: 'flex', gap: 6, alignItems: 'center',
                }}>
                  <span style={{
                    padding: '1px 6px', borderRadius: 10, fontWeight: 600,
                    fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.3px',
                    background: inc.severity === 'CRITICAL' ? '#FDE8E8' : '#FFF3E0',
                    color: inc.severity === 'CRITICAL' ? '#C62828' : '#E65100',
                  }}>
                    {inc.severity}
                  </span>
                  <span>Â·</span>
                  <span>{timeAgo(inc.createdAt)}</span>
                </div>
              </div>
              {/* Unread dot */}
              <div style={{
                width: 7, height: 7, borderRadius: '50%',
                background: 'var(--color-coral)', flexShrink: 0, marginTop: 6,
              }} />
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {incidents.length > 0 && (
        <div style={{
          padding: '10px 16px', borderTop: '1px solid var(--color-border)',
          textAlign: 'center',
        }}>
          <a href="/incidents" style={{
            fontSize: '0.78rem', color: 'var(--color-coral)', fontWeight: 600,
            textDecoration: 'none',
          }}>
            View all incidents â†’
          </a>
        </div>
      )}
    </div>
  );
}

/* â”€â”€ Profile Dropdown â”€â”€ */
function ProfileDropdown({ user, onLogout, onClose }) {
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const initials = user?.fullName
    ? user.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : (user?.email?.[0] || 'U').toUpperCase();

  const items = [
    { icon: IconUserCircle, label: 'Profile', action: () => { navigate('/settings'); onClose(); } },
    { icon: IconSettings, label: 'Account Settings', action: () => { navigate('/settings'); onClose(); } },
    { icon: IconSignOut, label: 'IconSignOut', action: onLogout, danger: true },
  ];

  return (
    <div ref={ref} style={{
      position: 'absolute', top: 46, right: 0, width: 220,
      background: '#fff', borderRadius: 12, border: '1px solid var(--color-border)',
      boxShadow: '0 8px 32px rgba(32,43,69,0.14)', zIndex: 200, overflow: 'hidden',
      animation: 'fadeIn 0.15s ease',
    }}>
      {/* User info */}
      <div style={{
        padding: '14px 16px 12px', borderBottom: '1px solid var(--color-border)',
        display: 'flex', gap: 10, alignItems: 'center',
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg,#EE6047,#d44b30)',
          color: '#fff', fontWeight: 700, fontSize: '0.8rem',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 2px 6px rgba(238,96,71,0.35)',
        }}>
          {initials}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{
            fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-navy)',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {user?.fullName || user?.email}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', marginTop: 2 }}>
            {user?.email}
          </div>
        </div>
      </div>

      {/* Role badge */}
      <div style={{ padding: '8px 16px 4px' }}>
        <RolePill role={user?.role} />
      </div>

      {/* Menu items */}
      <div style={{ padding: '4px 6px 6px' }}>
        {items.map(({ icon: Icon, label, action, danger }) => (
          <button key={label} onClick={action} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            width: '100%', padding: '9px 10px', border: 'none',
            background: 'none', cursor: 'pointer', borderRadius: 7,
            color: danger ? '#C62828' : 'var(--color-navy)',
            fontSize: '0.835rem', fontWeight: 500, textAlign: 'left',
            transition: 'background 0.12s',
          }}
            onMouseEnter={e => (e.currentTarget.style.background = danger ? '#FDE8E8' : 'var(--color-light-grey)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            <Icon size={15} weight="regular" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* â”€â”€ Search Bar â”€â”€ */
function SearchBar() {
  const [focused, setFocused] = useState(false);
  const [val, setVal] = useState('');
  const navigate = useNavigate();

  const handleSearch = () => {
    const q = val.trim();
    if (!q) return;
    // Navigate to calls page with search query as URL param
    navigate(`/calls?search=${encodeURIComponent(q)}`);
    setVal('');
    setFocused(false);
    document.getElementById('nav-search')?.blur();
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleSearch();
    if (e.key === 'Escape') {
      setVal('');
      document.getElementById('nav-search')?.blur();
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <div
        onClick={() => document.getElementById('nav-search')?.focus()}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: focused ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.08)',
          border: `1px solid ${focused ? 'rgba(255,255,255,0.22)' : 'transparent'}`,
          borderRadius: 8, padding: '6px 12px', transition: 'all 0.15s',
          cursor: 'text', width: 220,
        }}
      >
        <IconSearch size={14} style={{ color: 'rgba(255,255,255,0.45)', flexShrink: 0 }} />
        <input
          id="nav-search"
          value={val}
          onChange={e => setVal(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={handleKey}
          placeholder="Search calls, agents..."
          style={{
            background: 'none', border: 'none', outline: 'none',
            color: '#fff', fontSize: '0.8rem', width: '100%',
          }}
        />
        {val && (
          <button
            onMouseDown={e => { e.preventDefault(); setVal(''); }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'rgba(255,255,255,0.4)', display: 'flex', padding: 0,
            }}
          >
            <IconX size={12} />
          </button>
        )}
      </div>
      {/* Hint shown while typing */}
      {focused && val.length > 0 && (
        <div style={{
          position: 'absolute', top: 38, left: 0, right: 0,
          background: '#fff', borderRadius: 8, border: '1px solid var(--color-border)',
          boxShadow: '0 6px 20px rgba(32,43,69,0.14)', padding: '8px 12px',
          zIndex: 300, animation: 'fadeIn 0.12s ease',
        }}>
          <div
            onMouseDown={handleSearch}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '7px 8px', borderRadius: 6, cursor: 'pointer',
              color: 'var(--color-navy)', fontSize: '0.82rem',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            <IconSearch size={13} style={{ color: 'var(--color-muted)', flexShrink: 0 }} />
            <span>Search calls for <strong>"{val}"</strong></span>
          </div>
        </div>
      )}
    </div>
  );
}

/* â”€â”€ Main Navbar â”€â”€ */
export default function Navbar() {
  const { user, IconSignOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [incidents, setIncidents] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const crumbs = getBreadcrumbs(location.pathname);

  useEffect(() => {
    api.get('/api/incidents?size=8&sort=createdAt,desc')
      .then(res => {
        const content = res.data?.content || [];
        setIncidents(content.filter(i => i.status === 'OPEN' || i.status === 'UNDER_REVIEW'));
      })
      .catch(() => {});
  }, [location.pathname]);

  const alertCount = incidents.length;

  const initials = user?.fullName
    ? user.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : (user?.email?.[0] || 'U').toUpperCase();

  const handleLogout = () => {
    IconSignOut();
    navigate('/login');
  };

  return (
    <header style={{
      height: 60,
      background: 'var(--color-navy)',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 20px 0 24px',
      gap: 16,
      flexShrink: 0,
      boxShadow: '0 1px 0 rgba(0,0,0,0.12)',
    }}>

      {/* Breadcrumbs */}
      <nav style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 5 }}>
        {crumbs.map((crumb, i) => (
          <React.Fragment key={crumb.path}>
            {i > 0 && (
              <IconCaretRight size={13} style={{ color: 'rgba(255,255,255,0.25)', flexShrink: 0 }} />
            )}
            <span style={{
              fontSize: '0.82rem',
              color: i === crumbs.length - 1 ? '#fff' : 'rgba(255,255,255,0.4)',
              fontWeight: i === crumbs.length - 1 ? 600 : 400,
              letterSpacing: i === crumbs.length - 1 ? '-0.1px' : 0,
            }}>
              {crumb.label}
            </span>
          </React.Fragment>
        ))}
      </nav>

      {/* Search */}
      <SearchBar />

      {/* Notification bell */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => { setShowNotif(v => !v); setShowProfile(false); }}
          style={{
            background: showNotif ? 'rgba(255,255,255,0.1)' : 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.65)',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            padding: 8,
            borderRadius: 8,
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => { if (!showNotif) e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
          onMouseLeave={e => { if (!showNotif) e.currentTarget.style.background = 'none'; }}
        >
          <IconBell size={18} weight="regular" />
          {alertCount > 0 && (
            <span style={{
              position: 'absolute', top: 4, right: 4,
              width: 17, height: 17, borderRadius: '50%',
              background: '#EE6047',
              color: '#fff', fontSize: '0.58rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1.5px solid var(--color-navy)',
              lineHeight: 1,
            }}>
              {alertCount > 9 ? '9+' : alertCount}
            </span>
          )}
        </button>
        {showNotif && (
          <NotifPanel
            incidents={incidents}
            onClose={() => setShowNotif(false)}
            onMarkAll={() => setShowNotif(false)}
          />
        )}
      </div>

      {/* Divider */}
      <div style={{ width: 1, height: 24, background: 'rgba(255,255,255,0.1)' }} />

      {/* Profile button */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => { setShowProfile(v => !v); setShowNotif(false); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 9,
            background: showProfile ? 'rgba(255,255,255,0.1)' : 'none',
            border: 'none', cursor: 'pointer',
            padding: '5px 8px 5px 5px',
            borderRadius: 8, transition: 'background 0.15s',
          }}
          onMouseEnter={e => { if (!showProfile) e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; }}
          onMouseLeave={e => { if (!showProfile) e.currentTarget.style.background = 'none'; }}
        >
          {/* Avatar */}
          <div style={{
            width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg,#EE6047,#d44b30)',
            color: '#fff', fontWeight: 700, fontSize: '0.72rem',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(238,96,71,0.4)',
          }}>
            {initials}
          </div>
          {/* Name + role */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff', lineHeight: 1, whiteSpace: 'nowrap' }}>
              {user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}
            </span>
            <RolePill role={user?.role} />
          </div>
          <IconCaretDown
            size={13}
            weight="regular"
            style={{
              color: 'rgba(255,255,255,0.4)',
              transform: showProfile ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s',
            }}
          />
        </button>

        {showProfile && (
          <ProfileDropdown
            user={user}
            onLogout={handleLogout}
            onClose={() => setShowProfile(false)}
          />
        )}
      </div>
    </header>
  );
}



