import { useState } from 'react';
import { useApi } from '../hooks/useApi';
import { api } from '../api/client';
import { SectionHeader, DataTable, StatusBadge, LoadingSpinner, ErrorMsg, Modal, FormField, inputStyle, selectStyle } from '../components/UI';

export default function Employees() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const { data, loading, error, refetch } = useApi(
    () => api.employees({ search, limit: 50 }), [search]
  );
  const { data: depts } = useApi(() => api.departments());

  const employees = data?.data || [];

  const saveEmployee = async () => {
    setSaving(true);
    try {
      await api.createEmployee(form);
      setShowAdd(false);
      setForm({});
      setMsg('Employee added successfully.');
      refetch();
    } catch (e) {
      setMsg('Error: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'employee_number', label: 'Emp #', style: { fontWeight: 600, color: '#1B4F72' } },
    { key: 'name', label: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'job_title', label: 'Title' },
    { key: 'department_name', label: 'Department' },
    { key: 'province', label: 'Province' },
    { key: 'race_group', label: 'Race Group' },
    { key: 'basic_salary', label: 'Salary (R)', render: v => `R ${Number(v).toLocaleString()}` },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];

  return (
    <div>
      <SectionHeader title="Employee Records & Onboarding" subtitle="BCEA-compliant employee profiles — click any row to view full record" action="+ Add Employee" onAction={() => setShowAdd(true)} />

      {msg && <div style={{ background: msg.startsWith('Error') ? '#F8D7DA' : '#D4EDDA', color: msg.startsWith('Error') ? '#842029' : '#155724', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: '1rem' }}>{msg}</div>}

      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email, or employee number..."
        style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #DEE2E6', fontSize: 14, marginBottom: '1rem', boxSizing: 'border-box' }} />

      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : (
        <DataTable columns={columns} rows={employees} onRowClick={setSelected} />
      )}

      {selected && (
        <Modal title={`${selected.first_name} ${selected.last_name}`} onClose={() => setSelected(null)}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              ['Employee Number', selected.employee_number],
              ['Job Title', selected.job_title],
              ['Department', selected.department_name],
              ['Province', selected.province],
              ['Race Group', selected.race_group],
              ['Gender', selected.gender],
              ['Employment Type', selected.employment_type],
              ['Start Date', selected.start_date?.slice(0, 10)],
              ['Status', selected.status],
              ['Monthly Salary', `R ${Number(selected.basic_salary).toLocaleString()}`],
              ['Email', selected.email],
              ['Phone', selected.phone],
            ].map(([k, v]) => (
              <div key={k} style={{ background: '#F8F9FA', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: '#6C757D', textTransform: 'uppercase', marginBottom: 2 }}>{k}</div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{v || '—'}</div>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {showAdd && (
        <Modal title="Add New Employee" onClose={() => setShowAdd(false)}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
            {[['first_name','First Name'],['last_name','Last Name'],['email','Email'],['phone','Phone'],['employee_number','Employee Number'],['id_number','SA ID Number'],['job_title','Job Title'],['province','Province']].map(([key, label]) => (
              <FormField key={key} label={label}>
                <input style={inputStyle} value={form[key] || ''} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
              </FormField>
            ))}
            <FormField label="Department">
              <select style={selectStyle} value={form.department_id || ''} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))}>
                <option value="">Select...</option>
                {(depts || []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </FormField>
            <FormField label="Race Group">
              <select style={selectStyle} value={form.race_group || ''} onChange={e => setForm(f => ({ ...f, race_group: e.target.value }))}>
                <option value="">Select...</option>
                {['Black African','Coloured','Indian/Asian','White','Foreign National'].map(r => <option key={r}>{r}</option>)}
              </select>
            </FormField>
            <FormField label="Gender">
              <select style={selectStyle} value={form.gender || ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
                <option value="">Select...</option>
                {['Male','Female','Non-binary','Prefer not to say'].map(g => <option key={g}>{g}</option>)}
              </select>
            </FormField>
            <FormField label="Employment Type">
              <select style={selectStyle} value={form.employment_type || 'Permanent'} onChange={e => setForm(f => ({ ...f, employment_type: e.target.value }))}>
                {['Permanent','Fixed-Term','Part-Time','Casual','Intern'].map(t => <option key={t}>{t}</option>)}
              </select>
            </FormField>
            <FormField label="Start Date">
              <input type="date" style={inputStyle} value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
            </FormField>
            <FormField label="Basic Monthly Salary (R)">
              <input type="number" style={inputStyle} value={form.basic_salary || ''} onChange={e => setForm(f => ({ ...f, basic_salary: e.target.value }))} />
            </FormField>
          </div>
          <button onClick={saveEmployee} disabled={saving} style={{ marginTop: 16, width: '100%', padding: '11px', background: '#1B4F72', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            {saving ? 'Saving...' : 'Add Employee'}
          </button>
        </Modal>
      )}
    </div>
  );
}
