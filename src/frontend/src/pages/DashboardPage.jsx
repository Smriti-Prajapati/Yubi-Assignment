import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PhoneCall, AlertTriangle, ShieldAlert, CheckCircle, Clock, TrendingUp,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import api from '../services/api.js';
import StatCard from '../components/StatCard.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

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

function ChartCard({ title, children }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 'var(--radius-md)', padding: 20,
      border: '1px solid var(--color-border)', boxShadow: '0 1px 4px var(--color-shadow)',
    }}>
      <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 20, color: 'var(--color-navy)' }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [sevData, setSevData] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoadingOverview(true);
    Promise.all([
      api.get('/api/analytics/overview'),
      api.get('/api/analytics/violations/severity').catch(() => ({ data: [] })),
    ])
      .then(([ovRes, sevRes]) => {
        setOverview(ovRes.data);
        const raw = sevRes.data;
        if (Array.isArray(raw)) {
          setSevData(raw.map(item => ({
            name: item.severity || item.name,
            value: item.count || item.value || 0,
          })));
        }
      })
      .catch(() => setError('Unable to load analytics. The API may be unavailable.'))
      .finally(() => setLoadingOverview(false));

    api.get('/api/incidents?size=5')
      .then(res => {
        const data = res.data;
        setIncidents(data?.content || (Array.isArray(data) ? data : []));
      })
      .catch(() => {})
      .finally(() => setLoadingIncidents(false));
  }, []);

  const statCards = overview
    ? [
        { title: 'Total Calls',       value: overview.totalCalls       ?? 0, icon: PhoneCall,    color: '#1565C0', trend: 'up' },
        { title: 'Evaluated',          value: overview.evaluatedCalls   ?? 0, icon: CheckCircle,  color: '#2E7D32', trend: 'up' },
        { title: 'Violations',         value: overview.totalViolations  ?? 0, icon: AlertTriangle,color: '#E65100', trend: null },
        { title: 'Critical Incidents', value: overview.activeCriticalIncidents ?? 0, icon: ShieldAlert,  color: '#C62828', trend: 'down' },
        {
          title: 'Compliance Rate',
          value: overview.complianceRate != null ? `${overview.complianceRate}%` : '—',
          icon: TrendingUp,
          color: '#2E7D32',
          trend: 'up',
          subtitle: 'of evaluated calls passed',
        },
        {
          title: 'Avg Eval Time',
          value: overview.avgEvaluationMs != null
            ? `${Math.round(overview.avgEvaluationMs)}ms`
            : '—',
          icon: Clock,
          color: 'var(--color-coral)',
          subtitle: 'per call evaluation',
        },
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, animation: 'fadeIn 0.25s ease' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Real-time compliance monitoring overview
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {/* KPI Cards */}
      {loadingOverview ? (
        <LoadingSkeleton variant="card" count={6} />
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 16,
        }}>
          {statCards.map(card => (
            <StatCard key={card.title} {...card} />
          ))}
        </div>
      )}

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <ChartCard title="Calls this week">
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
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }}
                cursor={{ stroke: 'var(--color-coral)', strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="calls"
                stroke="var(--color-coral)"
                strokeWidth={2}
                fill="url(#callsGradient)"
                dot={{ r: 3, fill: 'var(--color-coral)', strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Violations by severity">
          {sevData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={sevData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {sevData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={PIE_COLORS[entry.name?.toUpperCase()] || '#ccc'}
                    />
                  ))}
                </Pie>
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span style={{ fontSize: 11, color: 'var(--color-navy)' }}>{value}</span>
                  )}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{
              height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--color-muted)', fontSize: '0.85rem',
            }}>
              No violation data available
            </div>
          )}
        </ChartCard>
      </div>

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
            View all →
          </button>
        </div>

        <div style={{
          background: '#fff', borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)', overflow: 'hidden',
          boxShadow: '0 1px 4px var(--color-shadow)',
        }}>
          {loadingIncidents ? (
            <div style={{ padding: 16 }}>
              <LoadingSkeleton rows={5} cols={5} />
            </div>
          ) : incidents.length === 0 ? (
            <div style={{
              padding: 40, textAlign: 'center',
              color: 'var(--color-muted)', fontSize: '0.875rem',
            }}>
              No incidents found
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Title', 'Severity', 'Status', 'Call ID', 'Created'].map(h => (
                    <th key={h} style={{
                      padding: '10px 16px', textAlign: 'left',
                      fontSize: '0.72rem', fontWeight: 700,
                      color: 'var(--color-muted)', textTransform: 'uppercase',
                      letterSpacing: '0.5px', borderBottom: '1px solid var(--color-border)',
                      whiteSpace: 'nowrap',
                    }}>
                      {h}
                    </th>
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
                    <td style={{ padding: '12px 16px' }}>
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <StatusBadge status={inc.status} />
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', fontFamily: 'monospace' }}>
                      {inc.callId ? String(inc.callId).slice(-8) : '—'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                      {inc.createdAt ? new Date(inc.createdAt).toLocaleDateString() : '—'}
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
