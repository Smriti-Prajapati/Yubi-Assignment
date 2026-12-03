import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import api from '../services/api.js';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';

function aggregateByAgent(calls) {
  const map = {};
  for (const call of calls) {
    const id = call.agentId || 'Unknown';
    if (!map[id]) {
      map[id] = { agentId: id, totalCalls: 0, violations: 0, totalRisk: 0, riskCount: 0 };
    }
    map[id].totalCalls += 1;
    const violationCount = call.violationCount ?? call.violations?.length ?? 0;
    map[id].violations += violationCount;
    if (call.riskScore !== undefined && call.riskScore !== null) {
      map[id].totalRisk += Number(call.riskScore);
      map[id].riskCount += 1;
    }
  }
  return Object.values(map).map(a => ({
    ...a,
    avgRisk: a.riskCount > 0 ? Math.round(a.totalRisk / a.riskCount) : 0,
    compliancePct: a.totalCalls > 0
      ? Math.round(((a.totalCalls - a.violations) / a.totalCalls) * 100)
      : 100,
  })).sort((a, b) => b.totalCalls - a.totalCalls);
}

const BAR_COLORS = ['#EE6047', '#E65100', '#F57F17', '#1565C0', '#2E7D32', '#6A1B9A'];

export default function AgentPerformancePage() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Fetch all calls (up to a reasonable limit) and aggregate client-side
    api.get('/api/calls', { params: { size: 200, page: 0 } })
      .then(res => {
        const data = res.data;
        const content = data?.content || (Array.isArray(data) ? data : []);
        setAgents(aggregateByAgent(content));
      })
      .catch(() => setError('Failed to load call data for agent analysis.'))
      .finally(() => setLoading(false));
  }, []);

  const chartData = agents.slice(0, 10).map(a => ({
    name: a.agentId.length > 12 ? a.agentId.slice(-10) : a.agentId,
    violations: a.violations,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, animation: 'fadeIn 0.25s ease' }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Agent Performance</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Compliance metrics aggregated from call monitoring data
        </p>
      </div>

      {/* Disclaimer */}
      <div style={{ display: 'flex', gap: 10, background: '#E3F2FD', border: '1px solid #90CAF9', borderRadius: 8, padding: '10px 14px', fontSize: '0.82rem', color: '#1565C0', alignItems: 'flex-start' }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>Agent performance data reflects call compliance monitoring only. It does not represent overall agent performance or quality scores.</span>
      </div>

      {error && (
        <div style={{ background: '#FDE8E8', color: '#C62828', borderRadius: 8, padding: '10px 14px', fontSize: '0.85rem' }}>{error}</div>
      )}

      {/* Chart */}
      {!loading && chartData.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', padding: 20, border: '1px solid var(--color-border)', boxShadow: '0 1px 4px var(--color-shadow)' }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 20 }}>Violations by Agent (top 10)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }}
                cursor={{ fill: 'rgba(238,96,71,0.06)' }}
              />
              <Bar dataKey="violations" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', overflow: 'hidden', boxShadow: '0 1px 4px var(--color-shadow)' }}>
        {loading ? (
          <div style={{ padding: 16 }}><LoadingSkeleton rows={8} cols={5} /></div>
        ) : agents.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>No call data available</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 580 }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Agent ID', 'Total Calls', 'Violations', 'Avg Risk Score', 'Compliance %'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--color-border)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {agents.map((agent, i) => {
                  const compColor = agent.compliancePct >= 90 ? '#2E7D32' : agent.compliancePct >= 70 ? '#E65100' : '#C62828';
                  return (
                    <tr
                      key={agent.agentId}
                      style={{ borderBottom: i < agents.length - 1 ? '1px solid var(--color-border)' : 'none', transition: 'background var(--transition)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-light-grey)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-navy)' }}>
                        {agent.agentId}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.9rem', fontWeight: 600 }}>
                        {agent.totalCalls}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.9rem', fontWeight: 600, color: agent.violations > 0 ? '#E65100' : '#2E7D32' }}>
                        {agent.violations}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '0.9rem', fontWeight: 600, color: agent.avgRisk > 50 ? '#C62828' : agent.avgRisk > 20 ? '#E65100' : '#2E7D32' }}>
                        {agent.avgRisk}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ flex: 1, height: 6, background: 'var(--color-light-grey)', borderRadius: 3, overflow: 'hidden', minWidth: 60 }}>
                            <div style={{ width: `${agent.compliancePct}%`, height: '100%', background: compColor, borderRadius: 3, transition: 'width 0.6s ease' }} />
                          </div>
                          <span style={{ fontSize: '0.875rem', fontWeight: 700, color: compColor, minWidth: 40, textAlign: 'right' }}>
                            {agent.compliancePct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
