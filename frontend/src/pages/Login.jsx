import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F4F6F9', fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      <div style={{ width: 420, background: '#fff', borderRadius: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        <div style={{ background: '#1B4F72', padding: '2rem', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginBottom: 12 }}>
            {['#007A4D','#FFB612','#DE3831','#002395','#000000','#FFFFFF'].map((c, i) => (
              <div key={i} style={{ height: 4, width: 36, background: c, borderRadius: 2 }} />
            ))}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#fff' }}>SA HR System</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>
            Comprehensive Human Resources Platform
          </div>
        </div>

        <form onSubmit={submit} style={{ padding: '2rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#495057', marginBottom: 6 }}>Email Address</label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)} required
              placeholder="your@company.co.za"
              style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #DEE2E6', fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#495057', marginBottom: 6 }}>Password</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)} required
              placeholder="••••••••"
              style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #DEE2E6', fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
            />
          </div>

          {error && (
            <div style={{ background: '#F8D7DA', color: '#842029', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} style={{ width: '100%', padding: '12px', background: '#1B4F72', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#F8F9FA', borderRadius: 8, fontSize: 12, color: '#6C757D' }}>
            <strong>Demo credentials:</strong><br />
            Admin: admin@company.co.za / Admin@HR2025!<br />
            HR Manager: priya.naidoo@company.co.za / Password123!<br />
            Employee: nomvula.dlamini@company.co.za / Password123!
          </div>
        </form>

        <div style={{ padding: '1rem 2rem', borderTop: '1px solid #DEE2E6', fontSize: 11, color: '#ADB5BD', textAlign: 'center' }}>
          BCEA · LRA · EEA · OHSA · PAYE/UIF/SDL · SETA compliant
        </div>
      </div>
    </div>
  );
}
