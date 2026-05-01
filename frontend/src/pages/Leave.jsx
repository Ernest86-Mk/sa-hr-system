import { useState } from 'react';
import { useApi } from '../hooks/useApi';
import { api } from '../api/client';
import { SectionHeader, StatusBadge, LoadingSpinner, ErrorMsg, Modal, FormField, selectStyle, inputStyle } from '../components/UI';
import { useAuth } from '../contexts/AuthContext';

export default function Leave() {
  const { isHR } = useAuth();
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const { data: reqData, loading, error, refetch } = useApi(() => api.leaveRequests({ limit: 50 }));
  const { data: leaveTypes } = useApi(() => api.leaveTypes());
  const { data: balances } = useApi(() => api.leaveBalances());

  const requests = reqData?.data || [];

  const decide = async (id, action) => {
    try {
      await api.decideLeave(id, action);
      refetch();
    } catch (e) {
      alert(e.message);
    }
  };

  const submit = async () => {
    setSaving(true);
    try {
      await api.createLeave(form);
      setShowNew(false);
      setForm({});
      setMsg('Leave request submitted.');
      refetch();
    } catch (e) {
      setMsg('Error: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SectionHeader title="Leave Management" subtitle="BCEA Section 20 — Annual, Sick, Family Responsibility & Maternity Leave" action="+ Request Leave" onAction={() => setShowNew(true)} />

      {msg && <div style={{ background: msg.startsWith('Error') ? '#F8D7DA' : '#D4EDDA', color: msg.startsWith('Error') ? '#842029' : '#155724', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: '1rem' }}>{msg}</div>}

      {balances && balances.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: '1.5rem' }}>
          {balances.map(b => (
            <div key={b.id} style={{ background: '#fff', border: '1px solid #DEE2E6', borderRadius: 10, padding: '1rem' }}>
              <div style={{ fontSize: 11, color: '#6C757D', marginBottom: 4 }}>{b.bcea_reference}</div>
              <div style={{ fontWeight: 700, fontSize: 20, color: '#1B4F72' }}>{b.available_days} days</div>
              <div style={{ fontSize: 12, color: '#212529' }}>{b.leave_type_name}</div>
            </div>
          ))}
        </div>
      )}

      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : (
        <div style={{ background: '#fff', border: '1px solid #DEE2E6', borderRadius: 10, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8F9FA' }}>
                {['Employee', 'Leave Type', 'From', 'To', 'Days', 'Status', ...(isHR ? ['Actions'] : [])].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: '#6C757D', fontSize: 12, borderBottom: '1px solid #DEE2E6' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requests.map((r, i) => (
                <tr key={r.id} style={{ background: i % 2 === 0 ? '#fff' : '#F8F9FA' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 600 }}>{r.employee_name}</td>
                  <td style={{ padding: '10px 14px' }}>{r.leave_type_name}</td>
                  <td style={{ padding: '10px 14px' }}>{r.from_date?.slice(0,10)}</td>
                  <td style={{ padding: '10px 14px' }}>{r.to_date?.slice(0,10)}</td>
                  <td style={{ padding: '10px 14px' }}>{r.days_requested}</td>
                  <td style={{ padding: '10px 14px' }}><StatusBadge status={r.status} /></td>
                  {isHR && (
                    <td style={{ padding: '10px 14px' }}>
                      {r.status === 'Pending' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => decide(r.id, 'approve')} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 6, border: 'none', background: '#1E8449', color: '#fff', cursor: 'pointer' }}>Approve</button>
                          <button onClick={() => decide(r.id, 'reject')} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 6, border: 'none', background: '#C0392B', color: '#fff', cursor: 'pointer' }}>Reject</button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {requests.length === 0 && (
                <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#6C757D' }}>No leave requests found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showNew && (
        <Modal title="Request Leave" onClose={() => setShowNew(false)}>
          <FormField label="Leave Type">
            <select style={selectStyle} value={form.leave_type_id || ''} onChange={e => setForm(f => ({ ...f, leave_type_id: e.target.value }))}>
              <option value="">Select leave type...</option>
              {(leaveTypes || []).map(lt => <option key={lt.id} value={lt.id}>{lt.name} ({lt.bcea_reference})</option>)}
            </select>
          </FormField>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <FormField label="From Date">
              <input type="date" style={inputStyle} value={form.from_date || ''} onChange={e => setForm(f => ({ ...f, from_date: e.target.value }))} />
            </FormField>
            <FormField label="To Date">
              <input type="date" style={inputStyle} value={form.to_date || ''} onChange={e => setForm(f => ({ ...f, to_date: e.target.value }))} />
            </FormField>
          </div>
          <FormField label="Reason">
            <textarea style={{ ...inputStyle, height: 80, resize: 'vertical' }} value={form.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
          </FormField>
          <button onClick={submit} disabled={saving} style={{ width: '100%', padding: '11px', background: '#1B4F72', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            {saving ? 'Submitting...' : 'Submit Request'}
          </button>
        </Modal>
      )}
    </div>
  );
}
