import { useState } from 'react';
import { useApi } from '../hooks/useApi';
import { api } from '../api/client';
import { SectionHeader, StatCard, StatusBadge, LoadingSpinner, ErrorMsg, DataTable, Modal, FormField, inputStyle, selectStyle, Badge } from '../components/UI';
import { useAuth } from '../contexts/AuthContext';

// ─── PAYROLL ────────────────────────────────────────────────────────────────
export function Payroll() {
  const { data: runs, loading, error, refetch } = useApi(() => api.payrollRuns());
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState('');
  const now = new Date();

  const runPayroll = async () => {
    if (!confirm(`Run payroll for ${now.toLocaleString('default',{month:'long'})} ${now.getFullYear()}?`)) return;
    setRunning(true);
    try {
      const r = await api.runPayroll(now.getMonth() + 1, now.getFullYear());
      setMsg(`Payroll complete — ${r.employeesProcessed} employees processed. Total net: R ${Number(r.totals.net).toLocaleString()}`);
      refetch();
    } catch (e) { setMsg('Error: ' + e.message); }
    finally { setRunning(false); }
  };

  const cols = [
    { key: 'period', label: 'Period', render: (_, r) => `${String(r.period_month).padStart(2,'0')}/${r.period_year}` },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
    { key: 'total_gross', label: 'Gross', render: v => `R ${Number(v).toLocaleString()}` },
    { key: 'total_paye', label: 'PAYE', render: v => `R ${Number(v).toLocaleString()}` },
    { key: 'total_uif', label: 'UIF', render: v => `R ${Number(v).toLocaleString()}` },
    { key: 'total_sdl', label: 'SDL', render: v => `R ${Number(v).toLocaleString()}` },
    { key: 'total_net', label: 'Net Pay', render: v => <strong>R {Number(v).toLocaleString()}</strong> },
  ];

  return (
    <div>
      <SectionHeader title="Payroll & Tax" subtitle="SARS 2024/25 tax tables · PAYE · UIF · SDL — automated monthly processing" action={running ? 'Processing...' : 'Run Payroll'} onAction={runPayroll} />
      {msg && <div style={{ background: msg.startsWith('Error') ? '#F8D7DA' : '#D4EDDA', color: msg.startsWith('Error') ? '#842029' : '#155724', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: '1rem' }}>{msg}</div>}
      <div style={{ background: '#FFF3CD', color: '#856404', borderRadius: 8, padding: '10px 14px', fontSize: 12, marginBottom: '1rem' }}>
        SARS 2024/25: Primary rebate R17,235. UIF capped at R177.12/month. SDL 1% of gross payroll. Tax brackets applied per SARS schedule.
      </div>
      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : <DataTable columns={cols} rows={runs || []} />}
    </div>
  );
}

// ─── PERFORMANCE ────────────────────────────────────────────────────────────
export function Performance() {
  const { data, loading, error } = useApi(() => api.performance());
  const RATING_COLOR = { Exceptional: ['#D4EDDA','#155724'], 'Exceeds Expectations': ['#D1ECF1','#0C5460'], 'Meets Expectations': ['#E2E3E5','#383D41'], Developing: ['#FFF3CD','#856404'], Unsatisfactory: ['#F8D7DA','#842029'] };

  const cols = [
    { key: 'employee_name', label: 'Employee', style: { fontWeight: 600 } },
    { key: 'reviewer_name', label: 'Reviewer' },
    { key: 'review_period', label: 'Period' },
    { key: 'review_date', label: 'Date', render: v => v?.slice(0,10) },
    { key: 'kpi_score', label: 'KPI %', render: v => v ? `${v}%` : '—' },
    { key: 'overall_rating', label: 'Rating', render: v => { const [bg, c] = RATING_COLOR[v] || ['#E2E3E5','#383D41']; return <Badge label={v || '—'} bg={bg} color={c} />; } },
    { key: 'pip_required', label: 'PIP', render: v => v ? <Badge label="PIP Required" bg="#F8D7DA" color="#842029" /> : '—' },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];
  return (
    <div>
      <SectionHeader title="Performance Management" subtitle="KPI tracking · appraisals · PIP plans · 360° reviews" action="+ New Review" />
      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : <DataTable columns={cols} rows={data || []} />}
    </div>
  );
}

// ─── RECRUITMENT ────────────────────────────────────────────────────────────
export function Recruitment() {
  const { data, loading, error, refetch } = useApi(() => api.jobs());
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const { data: depts } = useApi(() => api.departments());

  const save = async () => {
    setSaving(true);
    try { await api.createJob(form); setShowAdd(false); refetch(); }
    catch (e) { alert(e.message); }
    finally { setSaving(false); }
  };

  const cols = [
    { key: 'title', label: 'Position', style: { fontWeight: 600 } },
    { key: 'department_name', label: 'Department' },
    { key: 'location', label: 'Location' },
    { key: 'employment_type', label: 'Type' },
    { key: 'salary_min', label: 'Salary Band', render: (v, r) => `R${Number(v||0).toLocaleString()} – R${Number(r.salary_max||0).toLocaleString()}` },
    { key: 'ee_targeted', label: 'EE Targeted', render: v => v ? <Badge label="Yes" /> : '—' },
    { key: 'closing_date', label: 'Closes', render: v => v?.slice(0,10) },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];

  return (
    <div>
      <SectionHeader title="Recruitment & Job Postings" subtitle="EE-aligned hiring pipeline — track vacancies, applicants, and offers" action="+ Post Vacancy" onAction={() => setShowAdd(true)} />
      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : <DataTable columns={cols} rows={data || []} />}
      {showAdd && (
        <Modal title="Post New Vacancy" onClose={() => setShowAdd(false)}>
          {[['title','Job Title'],['location','Location']].map(([k,l]) => (
            <FormField key={k} label={l}><input style={inputStyle} value={form[k]||''} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}/></FormField>
          ))}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FormField label="Min Salary"><input type="number" style={inputStyle} value={form.salary_min||''} onChange={e=>setForm(f=>({...f,salary_min:e.target.value}))}/></FormField>
            <FormField label="Max Salary"><input type="number" style={inputStyle} value={form.salary_max||''} onChange={e=>setForm(f=>({...f,salary_max:e.target.value}))}/></FormField>
          </div>
          <FormField label="Department">
            <select style={selectStyle} value={form.department_id||''} onChange={e=>setForm(f=>({...f,department_id:e.target.value}))}>
              <option value="">Select...</option>
              {(depts||[]).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </FormField>
          <FormField label="Closing Date"><input type="date" style={inputStyle} value={form.closing_date||''} onChange={e=>setForm(f=>({...f,closing_date:e.target.value}))}/></FormField>
          <button onClick={save} disabled={saving} style={{width:'100%',padding:'11px',background:'#1B4F72',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:600,cursor:'pointer'}}>{saving?'Saving...':'Post Vacancy'}</button>
        </Modal>
      )}
    </div>
  );
}

// ─── DISCIPLINARY ───────────────────────────────────────────────────────────
export function Disciplinary() {
  const { data, loading, error, refetch } = useApi(() => api.disciplinary());
  const SEVERITY = { Minor:['#E2E3E5','#383D41'], Moderate:['#FFF3CD','#856404'], Serious:['#F8D7DA','#842029'], 'Gross Misconduct':['#842029','#fff'] };
  const cols = [
    { key: 'employee_name', label: 'Employee', style: { fontWeight: 600 } },
    { key: 'case_type', label: 'Type' },
    { key: 'charge', label: 'Charge', style: { maxWidth: 200 } },
    { key: 'severity', label: 'Severity', render: v => { const [bg,c]=SEVERITY[v]||[]; return <Badge label={v} bg={bg} color={c} />; } },
    { key: 'lra_reference', label: 'LRA Ref' },
    { key: 'stage', label: 'Stage', render: v => <StatusBadge status={v} /> },
    { key: 'hearing_date', label: 'Hearing Date', render: v => v?.slice(0,10) || '—' },
  ];
  return (
    <div>
      <SectionHeader title="Disciplinary & Grievance" subtitle="LRA Schedule 8 Code of Good Practice — full case management" action="+ Open Case" />
      <div style={{background:'#D1ECF1',color:'#0C5460',borderRadius:8,padding:'10px 14px',fontSize:12,marginBottom:'1rem'}}>
        Process: Charge Sheet → Notice → Hearing → Finding → Appeal → CCMA (if applicable)
      </div>
      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : <DataTable columns={cols} rows={data || []} />}
    </div>
  );
}

// ─── TRAINING ───────────────────────────────────────────────────────────────
export function Training() {
  const { data, loading, error } = useApi(() => api.training());
  const cols = [
    { key: 'name', label: 'Programme', style: { fontWeight: 600 } },
    { key: 'provider', label: 'Provider' },
    { key: 'seta', label: 'SETA' },
    { key: 'nqf_level', label: 'NQF', render: v => v ? `Level ${v}` : '—' },
    { key: 'duration_days', label: 'Days' },
    { key: 'cost_per_head', label: 'Cost/Head', render: v => v ? `R ${Number(v).toLocaleString()}` : 'Internal' },
    { key: 'deadline', label: 'Deadline', render: v => v?.slice(0,10) || '—' },
    { key: 'wsap_included', label: 'WSP', render: v => v ? <Badge label="Included" /> : '—' },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
  ];
  return (
    <div>
      <SectionHeader title="Training & Skills Development" subtitle="SETA-aligned programmes · WSP/ATR submissions · SDL compliance" action="+ Add Programme" />
      <div style={{background:'#FFF3CD',color:'#856404',borderRadius:8,padding:'10px 14px',fontSize:12,marginBottom:'1rem'}}>
        WSP submission deadline: 30 April annually. SDL levy: 1% of payroll. Claim back via SETA grants.
      </div>
      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : <DataTable columns={cols} rows={data || []} />}
    </div>
  );
}

// ─── EMPLOYMENT EQUITY ───────────────────────────────────────────────────────
export function EmploymentEquity() {
  const { data, loading, error } = useApi(() => api.equityReport());
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMsg message={error} />;
  const rows = data?.byRaceGender || [];
  const grouped = {};
  rows.forEach(r => { if (!grouped[r.race_group]) grouped[r.race_group] = {}; grouped[r.race_group][r.gender] = Number(r.count); });
  return (
    <div>
      <SectionHeader title="Employment Equity Reporting" subtitle="EEA Report — designated employer (50+ employees). Due 1 October annually." action="Generate EEA4 Report" />
      <div style={{background:'#fff',border:'1px solid #DEE2E6',borderRadius:10,overflow:'hidden'}}>
        <div style={{padding:'1rem',borderBottom:'1px solid #DEE2E6',fontWeight:700,fontSize:14}}>EEA2 Workforce Profile Table</div>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead>
            <tr style={{background:'#F8F9FA'}}>
              {['Race Group','Male','Female','Total','% of Workforce'].map(h=>(
                <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:600,color:'#6C757D',fontSize:12,borderBottom:'1px solid #DEE2E6'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(grouped).map(([race, g], i) => {
              const total = (g.Male||0) + (g.Female||0) + (g['Non-binary']||0);
              const grandTotal = rows.reduce((s,r)=>s+Number(r.count),0);
              return (
                <tr key={race} style={{background:i%2===0?'#fff':'#F8F9FA'}}>
                  <td style={{padding:'10px 14px',fontWeight:600}}>{race}</td>
                  <td style={{padding:'10px 14px'}}>{g.Male||0}</td>
                  <td style={{padding:'10px 14px'}}>{g.Female||0}</td>
                  <td style={{padding:'10px 14px',fontWeight:600}}>{total}</td>
                  <td style={{padding:'10px 14px'}}>{grandTotal ? ((total/grandTotal)*100).toFixed(1)+'%' : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{marginTop:12,background:'#D4EDDA',color:'#155724',borderRadius:8,padding:'10px 14px',fontSize:12}}>
        Disability data: {data?.disability?.disabled || 0} employees with disabilities out of {data?.disability?.total || 0} active ({data?.disability?.total ? ((data.disability.disabled/data.disability.total)*100).toFixed(1) : 0}%). PEPUDA target: 2% minimum.
      </div>
    </div>
  );
}

// ─── OHSA ───────────────────────────────────────────────────────────────────
export function OHSA() {
  const { data, loading, error, refetch } = useApi(() => api.incidents());
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ incident_date: new Date().toISOString().slice(0,10) });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try { await api.createIncident(form); setShowAdd(false); refetch(); }
    catch (e) { alert(e.message); }
    finally { setSaving(false); }
  };

  const cols = [
    { key: 'incident_date', label: 'Date', render: v => v?.slice(0,10) },
    { key: 'incident_type', label: 'Type', style: { fontWeight: 600 } },
    { key: 'location', label: 'Location' },
    { key: 'severity', label: 'Severity', render: v => <Badge label={v} bg={v==='Serious'||v==='Critical'?'#F8D7DA':v==='Moderate'?'#FFF3CD':'#D4EDDA'} color={v==='Serious'||v==='Critical'?'#842029':v==='Moderate'?'#856404':'#155724'} /> },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v} /> },
    { key: 'iol_reported', label: 'IOL Reported', render: v => v ? <Badge label="Yes" /> : 'No' },
  ];

  return (
    <div>
      <SectionHeader title="OHSA & Safety Management" subtitle="Occupational Health and Safety Act 85 of 1993 — incident register & compliance" action="Report Incident" onAction={() => setShowAdd(true)} />
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:'1.5rem'}}>
        <StatCard label="LTIs YTD" value={(data||[]).filter(i=>i.incident_type==='Lost Time Injury').length} sub="Lost Time Injuries" color="#C0392B" />
        <StatCard label="Near Misses" value={(data||[]).filter(i=>i.incident_type==='Near Miss').length} sub="Year to date" color="#D35400" />
        <StatCard label="Open Investigations" value={(data||[]).filter(i=>i.status==='Under Investigation').length} sub="Pending closure" color="#856404" />
      </div>
      {loading ? <LoadingSpinner /> : error ? <ErrorMsg message={error} /> : <DataTable columns={cols} rows={data || []} />}
      {showAdd && (
        <Modal title="Report Safety Incident" onClose={() => setShowAdd(false)}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FormField label="Incident Date"><input type="date" style={inputStyle} value={form.incident_date||''} onChange={e=>setForm(f=>({...f,incident_date:e.target.value}))}/></FormField>
            <FormField label="Location"><input style={inputStyle} value={form.location||''} onChange={e=>setForm(f=>({...f,location:e.target.value}))}/></FormField>
            <FormField label="Incident Type">
              <select style={selectStyle} value={form.incident_type||''} onChange={e=>setForm(f=>({...f,incident_type:e.target.value}))}>
                <option value="">Select...</option>
                {['Near Miss','First Aid','Medical Treatment','Lost Time Injury','Fatality','Property Damage','Environmental'].map(t=><option key={t}>{t}</option>)}
              </select>
            </FormField>
            <FormField label="Severity">
              <select style={selectStyle} value={form.severity||''} onChange={e=>setForm(f=>({...f,severity:e.target.value}))}>
                <option value="">Select...</option>
                {['Low','Moderate','Serious','Critical','Fatal'].map(s=><option key={s}>{s}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Description"><textarea style={{...inputStyle,height:80,resize:'vertical'}} value={form.description||''} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/></FormField>
          <button onClick={save} disabled={saving} style={{width:'100%',padding:'11px',background:'#C0392B',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:600,cursor:'pointer'}}>{saving?'Saving...':'Submit Incident Report'}</button>
        </Modal>
      )}
    </div>
  );
}

// ─── ENGAGEMENT ─────────────────────────────────────────────────────────────
export function Engagement() {
  const { data, loading, error } = useApi(() => api.surveys());
  const SCORES = [
    { label: 'Leadership & Culture', score: 76, benchmark: 72 },
    { label: 'Work-Life Balance', score: 68, benchmark: 70 },
    { label: 'Recognition & Rewards', score: 72, benchmark: 68 },
    { label: 'Career Development', score: 65, benchmark: 71 },
    { label: 'Team Collaboration', score: 81, benchmark: 74 },
  ];
  return (
    <div>
      <SectionHeader title="Employee Engagement" subtitle="Pulse surveys · eNPS tracking · sentiment analysis · recognition" action="Send Pulse Survey" />
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:'1.5rem'}}>
        <StatCard label="eNPS Score" value="+34" sub="Industry avg: +28" color="#E91E63" />
        <StatCard label="Survey Participation" value="87%" sub="Last pulse: Feb 2025" color="#9C27B0" />
        <StatCard label="Voluntary Turnover" value="8.2%" sub="Rolling 12 months" color="#3F51B5" />
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
        <div style={{background:'#fff',border:'1px solid #DEE2E6',borderRadius:12,padding:'1.25rem'}}>
          <h3 style={{margin:'0 0 1rem',fontSize:15,fontWeight:700}}>Engagement vs Benchmark</h3>
          {SCORES.map(s=>(
            <div key={s.label} style={{marginBottom:12}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
                <span>{s.label}</span>
                <span style={{fontWeight:600,color:s.score>=s.benchmark?'#1E8449':'#C0392B'}}>{s.score}% <span style={{color:'#6C757D',fontWeight:400}}>vs {s.benchmark}% bm</span></span>
              </div>
              <div style={{height:8,background:'#DEE2E6',borderRadius:4,position:'relative'}}>
                <div style={{height:8,width:`${s.score}%`,background:s.score>=s.benchmark?'#1E8449':'#C0392B',borderRadius:4}}/>
                <div style={{position:'absolute',top:0,left:`${s.benchmark}%`,width:2,height:8,background:'#6C757D'}}/>
              </div>
            </div>
          ))}
        </div>
        <div style={{background:'#fff',border:'1px solid #DEE2E6',borderRadius:12,padding:'1.25rem'}}>
          <h3 style={{margin:'0 0 1rem',fontSize:15,fontWeight:700}}>Active Surveys</h3>
          {loading ? <LoadingSpinner /> : (data||[]).length === 0 ? (
            <div style={{color:'#6C757D',fontSize:13,textAlign:'center',padding:'2rem 0'}}>No active surveys. Send a pulse survey to get started.</div>
          ) : (data||[]).map(s=>(
            <div key={s.id} style={{background:'#F8F9FA',borderRadius:8,padding:'10px 14px',marginBottom:8}}>
              <div style={{fontWeight:600,fontSize:13}}>{s.title}</div>
              <div style={{fontSize:12,color:'#6C757D'}}>{s.type} · {s.response_count} responses · <StatusBadge status={s.status} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
