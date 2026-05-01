import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Leave from './pages/Leave';
import { Payroll, Performance, Recruitment, Disciplinary, Training, EmploymentEquity, OHSA, Engagement } from './pages/Modules';

function Layout({ children }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', Arial, sans-serif", background: '#F4F6F9' }}>
      <Sidebar />
      <main style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ padding: '1.5rem 2rem', maxWidth: 1100 }}>
          {children}
        </div>
      </main>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/"             element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/employees"    element={<ProtectedRoute><Employees /></ProtectedRoute>} />
      <Route path="/payroll"      element={<ProtectedRoute><Payroll /></ProtectedRoute>} />
      <Route path="/leave"        element={<ProtectedRoute><Leave /></ProtectedRoute>} />
      <Route path="/performance"  element={<ProtectedRoute><Performance /></ProtectedRoute>} />
      <Route path="/recruitment"  element={<ProtectedRoute><Recruitment /></ProtectedRoute>} />
      <Route path="/disciplinary" element={<ProtectedRoute><Disciplinary /></ProtectedRoute>} />
      <Route path="/training"     element={<ProtectedRoute><Training /></ProtectedRoute>} />
      <Route path="/equity"       element={<ProtectedRoute><EmploymentEquity /></ProtectedRoute>} />
      <Route path="/ohsa"         element={<ProtectedRoute><OHSA /></ProtectedRoute>} />
      <Route path="/engagement"   element={<ProtectedRoute><Engagement /></ProtectedRoute>} />
      <Route path="*"             element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
