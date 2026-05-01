import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NAV = [
  { to: '/',             label: 'Dashboard',         icon: '⊞' },
  { to: '/employees',    label: 'Employees',          icon: '👤' },
  { to: '/payroll',      label: 'Payroll & Tax',      icon: '₽', hrOnly: true },
  { to: '/leave',        label: 'Leave',              icon: '📅' },
  { to: '/performance',  label: 'Performance',        icon: '◎' },
  { to: '/recruitment',  label: 'Recruitment',        icon: '⊕', hrOnly: true },
  { to: '/disciplinary', label: 'Disciplinary',       icon: '⚖', hrOnly: true },
  { to: '/training',     label: 'Training & SETA',    icon: '🎓' },
  { to: '/equity',       label: 'Employment Equity',  icon: '⊜', hrOnly: true },
  { to: '/ohsa',         label: 'OHSA & Safety',      icon: '⛑' },
  { to: '/engagement',   label: 'Engagement',         icon: '♥' },
];

export default function Sidebar() {
  const { user, logout, isHR } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const links = isHR ? NAV : NAV.filter(n => !n.hrOnly);

  return (
    <div style={{ width: 230, background: '#1B4F72', color: '#fff', display: 'flex', flexDirection: 'column', flexShrink: 0, minHeight: '100vh' }}>
      <div style={{ padding: '1.25rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
          {['#007A4D','#FFB612','#DE3831','#002395','#000000','#FFFFFF'].map((c, i) => (
            <div key={i} style={{ height: 3, flex: 1, background: c, borderRadius: 2 }} />
          ))}
        </div>
        <div style={{ fontWeight: 800, fontSize: 14, letterSpacing: '0.3px' }}>SA HR SYSTEM</div>
        <div style={{ fontSize: 10, opacity: 0.6, marginTop: 2 }}>Comprehensive HR Platform</div>
      </div>

      <nav style={{ flex: 1, padding: '0.5rem 0', overflowY: 'auto' }}>
        {links.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px',
              color: '#fff', textDecoration: 'none', fontSize: 13,
              background: isActive ? 'rgba(255,255,255,0.16)' : 'transparent',
              borderLeft: isActive ? '3px solid #FFB612' : '3px solid transparent',
              fontWeight: isActive ? 600 : 400,
              transition: 'background 0.15s',
            })}>
            <span style={{ fontSize: 15 }}>{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 2 }}>
          {user?.firstName} {user?.lastName}
        </div>
        <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 10 }}>{user?.role?.replace('_', ' ')}</div>
        <button onClick={handleLogout} style={{ width: '100%', padding: '7px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 6, color: '#fff', fontSize: 12, cursor: 'pointer' }}>
          Sign Out
        </button>
      </div>
    </div>
  );
}
