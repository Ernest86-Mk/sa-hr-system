const BASE = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('hr_token');
}

async function request(method, path, body) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401) {
    localStorage.removeItem('hr_token');
    localStorage.removeItem('hr_user');
    window.location.href = '/login';
    return;
  }

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  login: (email, password) => request('POST', '/auth/login', { email, password }),
  me: () => request('GET', '/auth/me'),
  changePassword: (body) => request('PUT', '/auth/change-password', body),
  dashboard: () => request('GET', '/dashboard'),
  employees: (params = {}) => { const q = new URLSearchParams(params).toString(); return request('GET', `/employees${q ? '?' + q : ''}`); },
  employee: (id) => request('GET', `/employees/${id}`),
  createEmployee: (body) => request('POST', '/employees', body),
  updateEmployee: (id, body) => request('PUT', `/employees/${id}`, body),
  terminateEmployee: (id, body) => request('POST', `/employees/${id}/terminate`, body),
  employeeStats: () => request('GET', '/employees/stats'),
  payrollRuns: () => request('GET', '/payroll/runs'),
  runPayroll: (month, year) => request('POST', '/payroll/run', { month, year }),
  calcPayroll: (id) => request('GET', `/payroll/calculate/${id}`),
  payslips: (employeeId) => request('GET', `/payroll/payslips/${employeeId}`),
  payrollStats: () => request('GET', '/payroll/stats'),
  leaveTypes: () => request('GET', '/leave/types'),
  leaveRequests: (params = {}) => { const q = new URLSearchParams(params).toString(); return request('GET', `/leave/requests${q ? '?' + q : ''}`); },
  createLeave: (body) => request('POST', '/leave/requests', body),
  decideLeave: (id, action, reason) => request('PUT', `/leave/requests/${id}/decision`, { action, rejection_reason: reason }),
  leaveBalances: (empId) => request('GET', empId ? `/leave/balances/${empId}` : '/leave/balances'),
  performance: () => request('GET', '/performance'),
  createReview: (body) => request('POST', '/performance', body),
  jobs: () => request('GET', '/jobs'),
  createJob: (body) => request('POST', '/jobs', body),
  disciplinary: () => request('GET', '/disciplinary'),
  createCase: (body) => request('POST', '/disciplinary', body),
  updateCase: (id, body) => request('PUT', `/disciplinary/${id}`, body),
  training: () => request('GET', '/training'),
  createTraining: (body) => request('POST', '/training', body),
  equityReport: () => request('GET', '/equity/report'),
  incidents: () => request('GET', '/incidents'),
  createIncident: (body) => request('POST', '/incidents', body),
  updateIncident: (id, body) => request('PUT', `/incidents/${id}`, body),
  surveys: () => request('GET', '/surveys'),
  createSurvey: (body) => request('POST', '/surveys', body),
  departments: () => request('GET', '/departments'),
};
