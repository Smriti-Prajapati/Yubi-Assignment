import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import api from '../services/api.js';
import StatCard from '../components/StatCard.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useRole } from '../context/RoleContext.jsx';
import { IconCalls, IconCheckCircle, IconInfo, IconLock, IconPhone, IconShieldWarning, IconTimer, IconTrendUp, IconUser, IconViolations, IconWarning } from '../components/Icons.jsx';
// Static week data â€” labelled clearly as sample
const WEEK_DATA = [
  { day: 'Mon', calls: 42 },
  { day: 'Tue', calls: 68 },
  { day: 'Wed', calls: 55 },
  { day: 'Thu', calls: 81 },
  { day: 'Fri', calls: 74 },
  { day: 'Sat', calls: 29 },
  { day: 'Sun', calls: 18 },
];

const PIE_COLORS = {
  CRITICAL: '#C62828',
  HIGH:     '#E65100',
  MEDIUM:   '#F57F17',
  LOW:      '#2E7D32',
};

// â”€â”€ Shared helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function SectionTitle({ children }) {
  return (
    <h2 style={{
      fontSize: '1rem', fontWeight: 700, color: 'var(--color-navy)',
      marginBottom: 16, letterSpacing: '-0.2px',
    }}>
      {children}
    </h2>
  );
}

function ErrorBanner({ message }) {
  return (
    <div style={{
      background: 'var(--color-coral-light)', color: '#C62828',
      border: '1px solid #EF9A9A', borderRadius: 'var(--radius-sm)',
      padding: '10px 14px', fontSize: '0.85rem', marginBottom: 16,
    }}>
      {message}
    </div>
  );
}

function InfoNote({ children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 8,
      background: '#F0F4FF', border: '1px solid #C5D4F5',
      borderRadius: 'var(--radius-sm)', padding: '10px 14px',
      fontSize: '0.82rem', color: '#1565C0',
    }}>
      <IconInfo size={15} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{children}</span>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 'var(--radius-md)', padding: 20,
      border: '1px solid var(--color-border)', boxShadow: '0 1px 4px var(--color-shadow)',
    }}>
      <div style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: subtitle ? 2 : 0 }}>
          {title}
        </h3>
        {subtitle && (
          <span style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>{subtitle}</span>
        )}
      </div>
      {children}
    </div>
  );
}

function SeverityPieChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div style={{
        height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--color-muted)', fontSize: '0.85rem',
      }}>
        No violation data available
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%" cy="50%"
          innerRadius={50} outerRadius={80}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={PIE_COLORS[entry.name?.toUpperCase()] || '#ccc'} />
          ))}
        </Pie>
        <Legend
          iconType="circle" iconSize={8}
          formatter={value => <span style={{ fontSize: 11, color: 'var(--color-navy)' }}>{value}</span>}
        />
        <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

// â”€â”€ Admin Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function AdminDashboard() {
  const navigate = useNavigate();
  const [overview, setOverview]       = useState(null);
  const [sevData, setSevData]         = useState([]);
  const [incidents, setIncidents]     = useState([]);
  const [loadingMain, setLoadingMain] = useState(true);
  const [loadingInc, setLoadingInc]   = useState(true);
  const [error, setError]             = useState('');

  useEffect(() => {
    setLoadingMain(true);
    Promise.all([
      api.get('/api/analytics/overview'),
      api.get('/api/analytics/violations/severity').catch(() => ({ data: [] })),
    ])
      .then(([ovRes, sevRes]) => {
        setOverview(ovRes.data);
        const raw = sevRes.data;
        if (Array.isArray(raw)) {
          setSevData(raw.map(item => ({
            name:  item.severity || item.name,
            value: item.count    || item.value || 0,
          })));
        }
      })
      .catch(() => setError('Unable to load analytics. The API may be unavailable.'))
      .finally(() => setLoadingMain(false));

    api.get('/api/incidents?size=5&sort=createdAt,desc')
      .then(res => {
        const data = res.data;
        setIncidents(data?.content || (Array.isArray(data) ? data : []));
      })
      .catch(() => {})
      .finally(() => setLoadingInc(false));
  }, []);

  const statCards = overview
    ? [
        {
          title: 'Total Calls',
          value: overview.totalCalls ?? 0,
          icon: IconPhone, color: '#1565C0', trend: 'up',
        },
        {
          title: 'Evaluated',
          value: overview.evaluatedCalls ?? 0,
          icon: IconCheckCircle, color: '#2E7D32', trend: 'up',
        },
        {
          title: 'Violations',
          value: overview.totalViolations ?? 0,
          icon: IconWarning, color: '#E65100', trend: null,
          subtitle: 'one call can have multiple',
        },
        {
          title: 'Critical Incidents',
          value: overview.activeCriticalIncidents ?? 0,
          icon: IconShieldWarning, color: '#C62828', trend: 'down',
        },
        {
          title: 'Compliance Rate',
          value: overview.complianceRate != null ? `${overview.complianceRate}%` : 'â€”',
          icon: IconTrendUp, color: '#2E7D32', trend: 'up',
          subtitle: 'of evaluated calls passed',
        },
        {
          title: 'Avg Eval Time',
          value: overview.avgEvaluationMs != null
            ? `${Math.round(overview.avgEvaluationMs)}ms`
            : 'â€”',
          icon: IconTimer, color: 'var(--color-coral)',
          subtitle: 'per call evaluation (ms)',
        },
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, animation: 'fadeIn 0.25s ease' }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Real-time compliance monitoring â€” Admin view
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {loadingMain ? (
        <LoadingSkeleton variant="card" count={6} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
          {statCards.map(card => <StatCard key={card.title} {...card} />)}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <ChartCard title="Calls this week" subtitle="Sample trend data">
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={WEEK_DATA} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="callsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#EE6047" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#EE6047" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Area type="monotone" dataKey="calls" stroke="var(--color-coral)" weight="regular"
                    fill="url(#callsGradient)" dot={{ r: 3, fill: 'var(--color-coral)', strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Violations by severity">
          <SeverityPieChart data={sevData} />
        </ChartCard>
      </div>

      {/* System note */}
      <InfoNote>
        427 calls, 757 violations â€” multiple violations per call is expected behavior. Each call is evaluated against all active policies.
      </InfoNote>

      {/* Recent Incidents */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <SectionTitle>Recent Incidents</SectionTitle>
          <button
            onClick={() => navigate('/incidents')}
            style={{
              background: 'none', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)', padding: '5px 14px',
              fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer',
              color: 'var(--color-navy)', transition: 'background var(--transition)',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            View all â†’
          </button>
        </div>

        <div style={{
          background: '#fff', borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)', overflow: 'hidden',
          boxShadow: '0 1px 4px var(--color-shadow)',
        }}>
          {loadingInc ? (
            <div style={{ padding: 16 }}><LoadingSkeleton rows={5} cols={5} /></div>
          ) : incidents.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>
              No incidents found
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Title', 'Severity', 'Status', 'Call ID', 'Created'].map(h => (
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
                {incidents.map((inc, i) => (
                  <tr
                    key={inc.id}
                    style={{
                      borderBottom: i < incidents.length - 1 ? '1px solid var(--color-border)' : 'none',
                      cursor: 'pointer', transition: 'background var(--transition)',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    onClick={() => navigate('/incidents')}
                  >
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 500, maxWidth: 220 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                        {inc.title || inc.description || `Incident ${inc.id}`}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}><SeverityBadge severity={inc.severity} /></td>
                    <td style={{ padding: '12px 16px' }}><StatusBadge status={inc.status} /></td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', fontFamily: 'monospace' }}>
                      {inc.callId ? String(inc.callId).slice(-8) : 'â€”'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                      {inc.createdAt ? new Date(inc.createdAt).toLocaleDateString() : 'â€”'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// â”€â”€ Reviewer Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function ReviewerDashboard() {
  const navigate = useNavigate();
  const [data, setData]           = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [loadingInc, setLoadingInc] = useState(true);
  const [error, setError]         = useState('');

  useEffect(() => {
    api.get('/api/analytics/dashboard/reviewer')
      .then(res => setData(res.data))
      .catch(() => setError('Unable to load reviewer analytics.'))
      .finally(() => setLoading(false));

    api.get('/api/incidents?status=OPEN&size=5')
      .then(res => {
        const d = res.data;
        setIncidents(d?.content || (Array.isArray(d) ? d : []));
      })
      .catch(() => {})
      .finally(() => setLoadingInc(false));
  }, []);

  const statCards = data
    ? [
        {
          title: 'Open Incidents',
          value: data.openIncidents ?? 0,
          icon: IconShieldWarning, color: '#C62828', trend: null,
        },
        {
          title: 'Unassigned Incidents',
          value: data.unassignedIncidents ?? 0,
          icon: IconUser, color: '#E65100', trend: null,
        },
        {
          title: 'Critical Violations',
          value: data.criticalViolations ?? 0,
          icon: IconWarning, color: '#B71C1C', trend: null,
        },
        {
          title: 'Calls Last 24h',
          value: data.callsLast24h ?? 0,
          icon: IconPhone, color: '#1565C0', trend: 'up',
        },
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, animation: 'fadeIn 0.25s ease' }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Reviewer workload overview
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <LoadingSkeleton variant="card" count={4} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 16 }}>
          {statCards.map(card => <StatCard key={card.title} {...card} />)}
        </div>
      )}

      {/* Compliance rate + resolved last 24h */}
      {!loading && data && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={{
            background: '#fff', borderRadius: 'var(--radius-md)', padding: 24,
            border: '1px solid var(--color-border)', boxShadow: '0 1px 4px var(--color-shadow)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              Compliance Rate
            </span>
            <span style={{ fontSize: '3rem', fontWeight: 800, color: '#2E7D32', letterSpacing: '-1px', lineHeight: 1 }}>
              {data.complianceRate != null ? `${data.complianceRate}%` : 'â€”'}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>of evaluated calls passed</span>
          </div>
          <div style={{
            background: '#fff', borderRadius: 'var(--radius-md)', padding: 24,
            border: '1px solid var(--color-border)', boxShadow: '0 1px 4px var(--color-shadow)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              Resolved Last 24h
            </span>
            <span style={{ fontSize: '3rem', fontWeight: 800, color: '#1565C0', letterSpacing: '-1px', lineHeight: 1 }}>
              {data.resolvedLast24h ?? 'â€”'}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>incidents resolved today</span>
          </div>
        </div>
      )}

      {/* My workload */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <SectionTitle>My Workload â€” Open Incidents</SectionTitle>
          <Link to="/incidents" style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--color-coral)', textDecoration: 'none' }}>
            View all â†’
          </Link>
        </div>

        <div style={{
          background: '#fff', borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)', overflow: 'hidden',
          boxShadow: '0 1px 4px var(--color-shadow)',
        }}>
          {loadingInc ? (
            <div style={{ padding: 16 }}><LoadingSkeleton rows={4} cols={4} /></div>
          ) : incidents.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>
              No open incidents â€” great!
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Title', 'Severity', 'Assigned To', 'Created'].map(h => (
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
                {incidents.map((inc, i) => (
                  <tr
                    key={inc.id}
                    style={{
                      borderBottom: i < incidents.length - 1 ? '1px solid var(--color-border)' : 'none',
                      cursor: 'pointer', transition: 'background var(--transition)',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    onClick={() => navigate('/incidents')}
                  >
                    <td style={{ padding: '12px 16px', fontSize: '0.875rem', fontWeight: 500, maxWidth: 240 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                        {inc.title || inc.description || `Incident ${inc.id}`}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}><SeverityBadge severity={inc.severity} /></td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                      {inc.assignedTo || 'Unassigned'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                      {inc.createdAt ? new Date(inc.createdAt).toLocaleDateString() : 'â€”'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <SectionTitle>Quick Actions</SectionTitle>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link
            to="/incidents"
            style={{
              padding: '10px 20px', background: 'var(--color-coral)', color: '#fff',
              borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', fontWeight: 600,
              textDecoration: 'none', display: 'inline-block',
              transition: 'background var(--transition)',
            }}
          >
            View unassigned incidents
          </Link>
          <Link
            to="/violations"
            style={{
              padding: '10px 20px', background: '#fff', color: 'var(--color-navy)',
              border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
              fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none',
              display: 'inline-block', transition: 'background var(--transition)',
            }}
          >
            Review violations
          </Link>
        </div>
      </div>
    </div>
  );
}

// â”€â”€ Viewer Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function ViewerDashboard() {
  const [data, setData]       = useState(null);
  const [sevData, setSevData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/api/analytics/dashboard/viewer'),
      api.get('/api/analytics/violations/severity').catch(() => ({ data: [] })),
    ])
      .then(([viewerRes, sevRes]) => {
        setData(viewerRes.data);
        const raw = sevRes.data;
        if (Array.isArray(raw)) {
          setSevData(raw.map(item => ({
            name:  item.severity || item.name,
            value: item.count    || item.value || 0,
          })));
        }
      })
      .catch(() => setError('Unable to load dashboard data.'))
      .finally(() => setLoading(false));
  }, []);

  const statCards = data
    ? [
        {
          title: 'Total Calls Monitored',
          value: data.totalCalls ?? 0,
          icon: IconPhone, color: '#1565C0', trend: 'up',
        },
        {
          title: 'Compliance Rate',
          value: data.complianceRate != null ? `${data.complianceRate}%` : 'â€”',
          icon: IconTrendUp, color: '#2E7D32', trend: 'up',
          subtitle: 'of evaluated calls passed',
        },
        {
          title: 'Total Violations',
          value: data.totalViolations ?? 0,
          icon: IconWarning, color: '#E65100', trend: null,
        },
        {
          title: 'Open Incidents',
          value: data.openIncidents ?? 0,
          icon: IconShieldWarning, color: '#C62828', trend: null,
        },
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, animation: 'fadeIn 0.25s ease' }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Compliance overview â€” read-only
        </p>
      </div>

      {/* Read-only banner */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        background: '#FFF8E1', border: '1px solid #FFE082',
        borderRadius: 'var(--radius-sm)', padding: '10px 14px',
        fontSize: '0.82rem', color: '#795548',
      }}>
        <FileWarning size={15} style={{ flexShrink: 0 }} />
        You have read-only access. Contact your administrator to make changes.
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <LoadingSkeleton variant="card" count={4} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 16 }}>
          {statCards.map(card => <StatCard key={card.title} {...card} />)}
        </div>
      )}

      {/* Compliance overview â€” big number */}
      {!loading && data && (
        <div style={{
          background: '#fff', borderRadius: 'var(--radius-md)', padding: 32,
          border: '1px solid var(--color-border)', boxShadow: '0 1px 4px var(--color-shadow)',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 12 }}>
            Compliance Overview
          </div>
          <div style={{ fontSize: '4.5rem', fontWeight: 800, color: '#2E7D32', letterSpacing: '-2px', lineHeight: 1 }}>
            {data.complianceRate != null ? `${data.complianceRate}%` : 'â€”'}
          </div>
          <div style={{ marginTop: 10, fontSize: '0.9rem', color: 'var(--color-muted)' }}>
            of evaluated calls are compliant
          </div>
        </div>
      )}

      {/* Violations by severity â€” read-only chart */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20, maxWidth: 480 }}>
        <ChartCard title="Violations by severity">
          {loading ? (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LoadingSkeleton variant="card-single" />
            </div>
          ) : (
            <SeverityPieChart data={sevData} />
          )}
        </ChartCard>
      </div>
    </div>
  );
}

// â”€â”€ Root export â€” picks dashboard by role â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function DashboardPage() {
  const { isAdmin, isReviewer } = useRole();

  if (isAdmin)    return <AdminDashboard />;
  if (isReviewer) return <ReviewerDashboard />;
  return <ViewerDashboard />;
}


