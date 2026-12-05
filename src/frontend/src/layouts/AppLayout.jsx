import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  ScrollText,
  BarChart2,
  History,
  Settings2,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Navbar from '../components/Navbar.jsx';

const NAV_ITEMS = [
  { label: 'Dashboard',         icon: LayoutDashboard,       to: '/',          end: true },
  { label: 'Call Monitoring',   icon: PhoneCall,             to: '/calls' },
  { label: 'Violations',        icon: ShieldAlert,           to: '/violations' },
  { label: 'Incidents',         icon: ShieldCheck,           to: '/incidents' },
  { label: 'Policies',          icon: ScrollText,            to: '/policies' },
  { label: 'Agent Performance', icon: BarChart2,           to: '/agents' },
  { label: 'Audit Logs',        icon: History,               to: '/audit' },
  { label: 'Settings',          icon: Settings2,             to: '/settings' },
];

/* Inline SVG symbol — shield with soundwave bars */
function EchoSymbol({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 44" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 2 L35 7.5 L35 22 C35 31 27.5 38 20 41 C12.5 38 5 31 5 22 L5 7.5 Z"
            fill="#EE6047" fillOpacity="0.18"/>
      <path d="M20 3.5 L33.5 8.5 L33.5 22 C33.5 30 26.5 36.5 20 39.5 C13.5 36.5 6.5 30 6.5 22 L6.5 8.5 Z"
            fill="none" stroke="#EE6047" strokeWidth="1.6"/>
      <rect x="11.5" y="19" width="2.4" height="6" rx="1.2" fill="#EE6047"/>
      <rect x="15.3" y="15.5" width="2.4" height="13" rx="1.2" fill="#EE6047"/>
      <rect x="19"   y="12"  width="2.4" height="20" rx="1.2" fill="#ffffff"/>
      <rect x="22.7" y="15.5" width="2.4" height="13" rx="1.2" fill="#EE6047"/>
      <rect x="26.3" y="19" width="2.4" height="6" rx="1.2" fill="#EE6047"/>
    </svg>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarWidth = collapsed ? 68 : 228;

  const initials = user?.fullName
    ? user.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : (user?.email?.[0] || 'U').toUpperCase();

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--color-cream)' }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: sidebarWidth,
        minWidth: sidebarWidth,
        background: '#1A2338',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.22s ease, min-width 0.22s ease',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 10,
        boxShadow: '2px 0 12px rgba(0,0,0,0.18)',
      }}>

        {/* Logo area */}
        <div style={{
          height: 60,
          display: 'flex',
          alignItems: 'center',
          padding: collapsed ? '0 17px' : '0 18px',
          gap: 11,
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          flexShrink: 0,
        }}>
          <EchoSymbol size={collapsed ? 30 : 32} />
          {!collapsed && (
            <div>
              <span style={{
                fontWeight: 800,
                fontSize: '1.08rem',
                color: '#fff',
                letterSpacing: '-0.4px',
                lineHeight: 1,
              }}>
                Echo
              </span>
              <div style={{
                fontSize: '0.6rem',
                color: 'rgba(255,255,255,0.35)',
                fontWeight: 500,
                letterSpacing: '0.8px',
                textTransform: 'uppercase',
                marginTop: 2,
              }}>
                Voice Safety
              </div>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: '10px 0', overflowY: 'auto', overflowX: 'hidden' }}>
          {NAV_ITEMS.map(({ label, icon: Icon, to, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: collapsed ? '10px 0' : '9px 14px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                margin: '1px 8px',
                borderRadius: 7,
                color: isActive ? '#fff' : 'rgba(255,255,255,0.52)',
                fontWeight: isActive ? 600 : 400,
                fontSize: '0.845rem',
                background: isActive ? 'rgba(238,96,71,0.16)' : 'transparent',
                borderLeft: isActive ? '2.5px solid #EE6047' : '2.5px solid transparent',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
                textDecoration: 'none',
              })}
              onMouseEnter={e => {
                if (!e.currentTarget.style.background.includes('rgba(238,96,71')) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.85)';
                }
              }}
              onMouseLeave={e => {
                if (!e.currentTarget.style.background.includes('rgba(238,96,71')) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.52)';
                }
              }}
            >
              <Icon size={17} strokeWidth={1.8} style={{ flexShrink: 0 }} />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User / logout at bottom */}
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.07)',
          padding: collapsed ? '12px 8px' : '12px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0,
        }}>
          {/* Avatar */}
          <div style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #EE6047, #d44b30)',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.72rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 2px 6px rgba(238,96,71,0.4)',
          }}>
            {initials}
          </div>
          {!collapsed && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#fff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {user?.fullName || user?.email || 'User'}
              </div>
              <div style={{
                fontSize: '0.68rem',
                color: 'rgba(255,255,255,0.4)',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
              }}>
                {user?.role}
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            title="Logout"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.4)',
              display: 'flex',
              alignItems: 'center',
              padding: 4,
              borderRadius: 6,
              transition: 'color 0.15s',
              flexShrink: 0,
            }}
            onMouseEnter={e => (e.currentTarget.style.color = '#EE6047')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}
          >
            <LogOut size={15} strokeWidth={1.8} />
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(c => !c)}
          style={{
            position: 'absolute',
            top: 20,
            right: -11,
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: '#1A2338',
            border: '1px solid rgba(255,255,255,0.14)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.5)',
            zIndex: 20,
            boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
            transition: 'color 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = '#EE6047')}
          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.5)')}
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </aside>

      {/* ── Main content area ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <Navbar />
        <main style={{
          flex: 1,
          overflowY: 'auto',
          padding: 24,
          background: 'var(--color-cream)',
        }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
