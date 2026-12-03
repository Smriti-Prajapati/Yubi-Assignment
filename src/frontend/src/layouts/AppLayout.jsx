import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PhoneCall,
  AlertTriangle,
  ShieldAlert,
  FileText,
  BarChart2,
  ScrollText,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Navbar from '../components/Navbar.jsx';

const NAV_ITEMS = [
  { label: 'Dashboard',         icon: LayoutDashboard, to: '/',          end: true },
  { label: 'Call Monitoring',   icon: PhoneCall,       to: '/calls' },
  { label: 'Violations',        icon: AlertTriangle,   to: '/violations' },
  { label: 'Incidents',         icon: ShieldAlert,     to: '/incidents' },
  { label: 'Policies',          icon: FileText,        to: '/policies' },
  { label: 'Agent Performance', icon: BarChart2,       to: '/agents' },
  { label: 'Audit Logs',        icon: ScrollText,      to: '/audit' },
  { label: 'Settings',          icon: Settings,        to: '/settings' },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarWidth = collapsed ? 64 : 220;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--color-cream)' }}>
      {/* Sidebar */}
      <aside
        style={{
          width: sidebarWidth,
          minWidth: sidebarWidth,
          background: 'var(--color-navy)',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.22s ease, min-width 0.22s ease',
          overflow: 'hidden',
          position: 'relative',
          zIndex: 10,
        }}
      >
        {/* Logo */}
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            padding: collapsed ? '0 14px' : '0 20px',
            gap: 10,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'var(--color-coral)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1rem',
              color: '#fff',
              flexShrink: 0,
            }}
          >
            E
          </div>
          {!collapsed && (
            <span
              style={{
                fontWeight: 700,
                fontSize: '1.1rem',
                color: '#fff',
                letterSpacing: '-0.3px',
                whiteSpace: 'nowrap',
              }}
            >
              Echo
            </span>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto', overflowX: 'hidden' }}>
          {NAV_ITEMS.map(({ label, icon: Icon, to, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: collapsed ? '10px 0' : '10px 16px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                margin: '1px 8px',
                borderRadius: 'var(--radius-sm)',
                color: isActive ? '#fff' : 'rgba(255,255,255,0.6)',
                fontWeight: isActive ? 600 : 400,
                fontSize: '0.875rem',
                background: isActive ? 'rgba(238,96,71,0.18)' : 'transparent',
                borderLeft: isActive ? '3px solid var(--color-coral)' : '3px solid transparent',
                transition: 'background var(--transition), color var(--transition)',
                whiteSpace: 'nowrap',
                textDecoration: 'none',
              })}
              onMouseEnter={e => {
                if (!e.currentTarget.style.background.includes('rgba(238,96,71')) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                }
              }}
              onMouseLeave={e => {
                if (!e.currentTarget.style.background.includes('rgba(238,96,71')) {
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <Icon size={18} style={{ flexShrink: 0 }} />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User / logout */}
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.08)',
            padding: collapsed ? '12px 8px' : '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexShrink: 0,
          }}
        >
          {!collapsed && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: '#fff',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.name || user?.email || 'User'}
              </div>
              <div
                style={{
                  fontSize: '0.7rem',
                  color: 'rgba(255,255,255,0.45)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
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
              color: 'rgba(255,255,255,0.5)',
              display: 'flex',
              alignItems: 'center',
              padding: 4,
              borderRadius: 6,
              transition: 'color var(--transition)',
              flexShrink: 0,
            }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-coral)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.5)')}
          >
            <LogOut size={16} />
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(c => !c)}
          style={{
            position: 'absolute',
            top: 20,
            right: -12,
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: 'var(--color-navy)',
            border: '1px solid rgba(255,255,255,0.15)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.6)',
            zIndex: 20,
          }}
        >
          {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>
      </aside>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <Navbar />
        <main
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 24,
            background: 'var(--color-cream)',
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
