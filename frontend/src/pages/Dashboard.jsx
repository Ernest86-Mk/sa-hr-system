import { useApi } from '../hooks/useApi';
import { api } from '../api/client';
import { StatCard, LoadingSpinner, ErrorMsg } from '../components/UI';
import { useAuth } from '../contexts/AuthContext';

const COMPLIANCE = [
  { label: 'EEA Report', due: '1 Oct 2025', type: 'warning' },
  { label: 'WSP Submission', due: '30 Apr 2025', type: 'danger' },
  { label: 'OHSA Audit', due: 'Last: 14 Jan 2025', type: 'success' },
  { label: 'UIF Filing', due: 'Monthly — due last day', type: 'info' },
];

const ALERT_COLORS = {
  warning: ['#FFF3CD','#856404'], danger: ['#F8D7DA','#842029'],
  success: ['#D4EDDA','#155724'], info: ['#D1ECF1','#0C5460'],
};

const RACES = [
  ['Black African', 58, '#1B4F72'],
  ['White', 22, '#117A65'],
  ['Coloured', 11, '#D35400'],
  ['Indian/Asian', 9, '#6C3483'],
];

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useApi(() => api.dashboard());
  const { data: empStats } = useApi(() => api.employeeStats());

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;
  if (error) return <ErrorMsg message={error} />;

  return (
    <div>
      <div style={{ background: 'linear-gradient(135deg, #1B4F72 0%, #2C3E50 100%)', color: '#fff', borderRadius: 12, padding: '1.5rem 2rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 36 }}>🇿🇦</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Welcome back, {user?.firstName || 'HR Manager'}</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.8 }}>
              SA HR System · BCEA · LRA · EEA · OHSA · PAYE/UIF/SDL compliant
            </p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: '1.5rem' }}>
        <StatCard label="Active Employees" value={data?.headcount?.active || '—'} sub={`of ${data?.headcount?.total || '—'} total`} color="#1B4F72" />
        <StatCard label="Pending Leave" value={data?.pending_leave || '0'} sub="Awaiting approval" color="#117A65" />
        <StatCard label="Open Vacancies" value={data?.open_jobs || '0'} sub="Active postings" color="#D35400" />
        <StatCard label="YTD Incidents" value={data?.incidents_ytd || '0'} sub="OHSA reported" color="#C0392B" />
        <StatCard label="Open Disc. Cases" value={data?.open_cases || '0'} sub="LRA cases" color="#6C3483" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div style={{ background: '#fff', border: '1px solid #DEE2E6', borderRadius: 10, padding: '1.25rem' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: 15, fontWeight: 700 }}>Compliance Calendar</h3>
          {COMPLIANCE.map((c, i) => {
            const [bg, color] = ALERT_COLORS[c.type];
            return (
              <div key={i} style={{ background: bg, color, borderRadius: 8, padding: '8px 12px', marginBottom: 8, fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600 }}>{c.label}</span>
                <span>{c.due}</span>
              </div>
            );
          })}
        </div>

        <div style={{ background: '#fff', border: '1px solid #DEE2E6', borderRadius: 10, padding: '1.25rem' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: 15, fontWeight: 700 }}>Workforce by Race Group</h3>
          {RACES.map(([label, pct, color]) => (
            <div key={label} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span>{label}</span>
                <span style={{ fontWeight: 600, color }}>{pct}%</span>
              </div>
              <div style={{ height: 6, background: '#DEE2E6', borderRadius: 3 }}>
                <div style={{ height: 6, width: `${pct}%`, background: color, borderRadius: 3 }} />
              </div>
            </div>
          ))}
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #DEE2E6', display: 'flex', gap: 16, fontSize: 13 }}>
            <span><span style={{ color: '#6C757D' }}>Female: </span><strong>46%</strong></span>
            <span><span style={{ color: '#6C757D' }}>Male: </span><strong>54%</strong></span>
            <span><span style={{ color: '#6C757D' }}>PWD: </span><strong>3%</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
