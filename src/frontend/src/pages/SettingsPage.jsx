import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle, User, Server, Cpu, Shield, Lock } from 'lucide-react';
import api from '../services/api.js';
import { useRole } from '../context/RoleContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function SectionCard({ title, icon: Icon, children }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 'var(--radius-md)',
      border: '1px solid var(--color-border)', padding: 24,
      boxShadow: '0 1px 4px var(--color-shadow)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--color-light-grey)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-coral)', flexShrink: 0 }}>
          <Icon size={18} />
        </div>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-navy)' }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function InfoRow({ label, value, mono }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
      <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', fontFamily: mono ? 'monospace' : undefined }}>
        {value ?? '—'}
      </span>
    </div>
  );
}

function HealthIndicator({ status }) {
  const up = status === 'UP';
  const unknown = !status;
  const Icon = up ? CheckCircle : unknown ? AlertTriangle : XCircle;
  const color = up ? '#2E7D32' : unknown ? '#E65100' : '#C62828';
  const label = up ? 'Healthy' : unknown ? 'Unknown' : 'Down';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Icon size={18} style={{ color }} />
      <span style={{ fontSize: '0.875rem', fontWeight: 600, color }}>{label}</span>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { isViewer, isReviewer, isAdmin } = useRole();
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState(false);

  useEffect(() => {
    api.get('/actuator/health')
      .then(res => setHealth(res.data))
      .catch(() => setHealthError(true))
      .finally(() => setHealthLoading(false));
  }, []);

  const roleBadgeStyle = (role) => {
    const styles = {
      ADMIN:    { bg: '#FDE8E8', color: '#C62828' },
      REVIEWER: { bg: '#E3F2FD', color: '#1565C0' },
      VIEWER:   { bg: '#F2F3F5', color: '#737986' },
    };
    return styles[role] || styles.VIEWER;
  };

  const rbs = roleBadgeStyle(user?.role);

  // Parse health components
  const components = health?.components || {};
  const dbStatus = components?.db?.status || health?.components?.datasource?.status;
  const redisStatus = components?.redis?.status;
  const rabbitStatus = components?.rabbit?.status;
  const diskStatus = components?.diskSpace?.status;

  // Check if LLM evaluation is enabled (look for relevant config in health or assume from status)
  const llmStatus = components?.llm?.status || (health?.status === 'UP' ? 'CONFIGURED' : null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'fadeIn 0.25s ease', maxWidth: 760 }}>
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>Settings</h1>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          System configuration and account information
        </p>
      </div>

      {/* Role-based banners */}
      {isViewer && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#FFF8E1', border: '1px solid #FFE082',
          borderRadius: 'var(--radius-sm)', padding: '10px 14px',
          fontSize: '0.82rem', color: '#795548',
        }}>
          <Lock size={15} style={{ flexShrink: 0 }} />
          Settings are read-only for your role.
        </div>
      )}
      {isReviewer && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#E3F2FD', border: '1px solid #90CAF9',
          borderRadius: 'var(--radius-sm)', padding: '10px 14px',
          fontSize: '0.82rem', color: '#1565C0',
        }}>
          <Lock size={15} style={{ flexShrink: 0 }} />
          System configuration requires Admin access.
        </div>
      )}

      {/* Profile */}
      <SectionCard title="Profile" icon={User}>
        <InfoRow label="Name" value={user?.name || '—'} />
        <InfoRow label="Email" value={user?.email || '—'} mono />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
          <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>Role</span>
          {user?.role && (
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', padding: '3px 10px', borderRadius: 20, background: rbs.bg, color: rbs.color }}>
              {user.role}
            </span>
          )}
        </div>
        <InfoRow label="User ID" value={user?.id} mono />
      </SectionCard>

      {/* System Health */}
      <SectionCard title="System Health" icon={Server}>
        {healthLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            <div style={{ width: 16, height: 16, border: '2px solid var(--color-border)', borderTopColor: 'var(--color-coral)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            Loading health status…
          </div>
        ) : healthError ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#E65100', fontSize: '0.875rem' }}>
            <AlertTriangle size={16} />
            Health endpoint unavailable — backend may be offline
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>Overall Status</span>
              <HealthIndicator status={health?.status} />
            </div>
            {dbStatus && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>Database</span>
                <HealthIndicator status={dbStatus} />
              </div>
            )}
            {redisStatus && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>Redis Cache</span>
                <HealthIndicator status={redisStatus} />
              </div>
            )}
            {rabbitStatus && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>RabbitMQ</span>
                <HealthIndicator status={rabbitStatus} />
              </div>
            )}
            {diskStatus && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--color-muted)', fontWeight: 500 }}>Disk Space</span>
                <HealthIndicator status={diskStatus} />
              </div>
            )}
            {Object.keys(components).length === 0 && (
              <div style={{ padding: '10px 0', fontSize: '0.875rem', color: 'var(--color-muted)' }}>
                No component details available
              </div>
            )}
          </>
        )}
      </SectionCard>

      {/* Evaluation Config */}
      <SectionCard title="Evaluation Configuration" icon={Cpu}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
          <div>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: 2 }}>LLM Evaluation</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>AI-powered conversational analysis</div>
          </div>
          <span style={{
            padding: '3px 12px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.4px',
            background: llmStatus ? 'var(--color-soft-green)' : 'var(--color-light-grey)',
            color: llmStatus ? '#2E7D32' : 'var(--color-muted)',
          }}>
            {llmStatus ? 'Enabled' : 'Unknown'}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
          <div>
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)', marginBottom: 2 }}>Deterministic Evaluation</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>Rule-based regex/keyword matching</div>
          </div>
          <span style={{ padding: '3px 12px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', background: 'var(--color-soft-green)', color: '#2E7D32' }}>
            Enabled
          </span>
        </div>
      </SectionCard>

      {/* Risk Thresholds */}
      <SectionCard title="Risk Thresholds" icon={Shield}>
        <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', marginBottom: 16, lineHeight: 1.6 }}>
          Risk scores are calculated per call based on detected violations, their severity, and policy weights.
        </p>
        {[
          { label: 'Low Risk',    range: '0 – 20',  color: '#2E7D32', bg: 'var(--color-soft-green)' },
          { label: 'Medium Risk', range: '21 – 50', color: '#E65100', bg: '#FFF3E0' },
          { label: 'High Risk',   range: '51 – 100',color: '#C62828', bg: '#FDE8E8' },
        ].map(item => (
          <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-navy)' }}>{item.label}</span>
            <span style={{ padding: '3px 12px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700, background: item.bg, color: item.color }}>
              {item.range}
            </span>
          </div>
        ))}
      </SectionCard>

      {/* Role Permissions — admin only */}
      {isAdmin && (
        <SectionCard title="Role Permissions" icon={Lock}>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', marginBottom: 16, lineHeight: 1.6 }}>
            Summary of what each role can do in the platform.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: 'var(--color-light-grey)' }}>
                  {['Permission', 'Admin', 'Reviewer', 'Viewer'].map(h => (
                    <th key={h} style={{
                      padding: '8px 12px', textAlign: 'left',
                      fontWeight: 700, color: 'var(--color-muted)',
                      fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.4px',
                      borderBottom: '1px solid var(--color-border)',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['View calls & violations', '✓', '✓', '✓'],
                  ['View incidents', '✓', '✓', '✓'],
                  ['Update incident status', '✓', '✓', '—'],
                  ['Add notes to incidents', '✓', '✓', '—'],
                  ['View policies', '✓', '✓', '✓'],
                  ['Create / edit policies', '✓', '—', '—'],
                  ['Toggle policy enabled/disabled', '✓', '—', '—'],
                  ['View audit logs', '✓', '✓', '—'],
                  ['Access settings', '✓', '—', '—'],
                  ['Run simulations', '✓', '—', '—'],
                ].map(([perm, admin, reviewer, viewer]) => (
                  <tr key={perm} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 500, color: 'var(--color-navy)' }}>{perm}</td>
                    <td style={{ padding: '9px 12px', color: admin === '✓' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{admin}</td>
                    <td style={{ padding: '9px 12px', color: reviewer === '✓' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{reviewer}</td>
                    <td style={{ padding: '9px 12px', color: viewer === '✓' ? '#2E7D32' : '#C62828', fontWeight: 700 }}>{viewer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
