const C = {
  primary: '#1B4F72', accent: '#C0392B', green: '#1E8449', teal: '#117A65',
  border: '#DEE2E6', surface: '#F8F9FA', text: '#212529', muted: '#6C757D',
};

export function StatCard({ label, value, sub, color }) {
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 10, padding: '1rem 1.25rem', borderLeft: `4px solid ${color || C.primary}` }}>
      <div style={{ fontSize: 11, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: color || C.primary }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export function Badge({ label, color, bg }) {
  return (
    <span style={{ background: bg || '#D4EDDA', color: color || C.green, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, display: 'inline-block', whiteSpace: 'nowrap' }}>
      {label}
    </span>
  );
}

export function SectionHeader({ title, subtitle, action, onAction }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: 0 }}>{title}</h2>
        {subtitle && <p style={{ fontSize: 13, color: C.muted, margin: '4px 0 0' }}>{subtitle}</p>}
      </div>
      {action && <button onClick={onAction} style={{ background: C.primary, color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{action}</button>}
    </div>
  );
}

export function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem', color: C.muted }}>
      <div style={{ width: 36, height: 36, border: `3px solid ${C.border}`, borderTop: `3px solid ${C.primary}`, borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: 12 }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <span style={{ fontSize: 14 }}>{message}</span>
    </div>
  );
}

export function ErrorMsg({ message }) {
  return (
    <div style={{ background: '#F8D7DA', color: '#842029', borderRadius: 8, padding: '1rem', fontSize: 14 }}>
      Error: {message}
    </div>
  );
}

export function DataTable({ columns, rows, onRowClick }) {
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: C.surface }}>
            {columns.map(col => (
              <th key={col.key} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: C.muted, fontSize: 12, borderBottom: `1px solid ${C.border}` }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || i}
              onClick={() => onRowClick && onRowClick(row)}
              style={{ background: i % 2 === 0 ? '#fff' : C.surface, cursor: onRowClick ? 'pointer' : 'default', transition: 'background 0.15s' }}
              onMouseEnter={e => onRowClick && (e.currentTarget.style.background = '#EBF5FB')}
              onMouseLeave={e => (e.currentTarget.style.background = i % 2 === 0 ? '#fff' : C.surface)}>
              {columns.map(col => (
                <td key={col.key} style={{ padding: '10px 14px', ...col.style }}>
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} style={{ padding: '2rem', textAlign: 'center', color: C.muted, fontSize: 14 }}>No records found</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: '#fff', borderRadius: 16, width: 560, maxHeight: '85vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: `1px solid ${C.border}` }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.muted }}>×</button>
        </div>
        <div style={{ padding: '1.5rem' }}>{children}</div>
      </div>
    </div>
  );
}

export function FormField({ label, children, note }) {
  return (
    <div style={{ marginBottom: '1rem' }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#495057', marginBottom: 5 }}>{label}</label>
      {children}
      {note && <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>{note}</div>}
    </div>
  );
}

export const inputStyle = {
  width: '100%', padding: '9px 12px', borderRadius: 7, border: `1px solid ${C.border}`,
  fontSize: 13, boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit',
};

export const selectStyle = { ...inputStyle, background: '#fff' };

export const STATUS_COLORS = {
  Active: ['#D4EDDA', '#155724'], Approved: ['#D4EDDA', '#155724'],
  Complete: ['#D4EDDA', '#155724'], Closed: ['#D4EDDA', '#155724'],
  Pending: ['#FFF3CD', '#856404'], Draft: ['#FFF3CD', '#856404'],
  'In Progress': ['#D1ECF1', '#0C5460'], Interviewing: ['#D1ECF1', '#0C5460'],
  Rejected: ['#F8D7DA', '#842029'], Terminated: ['#F8D7DA', '#842029'],
  Serious: ['#F8D7DA', '#842029'], Critical: ['#F8D7DA', '#842029'],
  Inactive: ['#E2E3E5', '#383D41'], Cancelled: ['#E2E3E5', '#383D41'],
};

export function StatusBadge({ status }) {
  const [bg, color] = STATUS_COLORS[status] || ['#E2E3E5', '#383D41'];
  return <Badge label={status} bg={bg} color={color} />;
}
