import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CallsPage from './pages/CallsPage.jsx';
import CallDetailPage from './pages/CallDetailPage.jsx';
import ViolationsPage from './pages/ViolationsPage.jsx';
import IncidentsPage from './pages/IncidentsPage.jsx';
import PoliciesPage from './pages/PoliciesPage.jsx';
import AuditLogsPage from './pages/AuditLogsPage.jsx';
import AgentPerformancePage from './pages/AgentPerformancePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null, info: null }; }
  static getDerivedStateFromError(e) { return { error: e }; }
  componentDidCatch(error, info) { this.setState({ info }); }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 32, fontFamily: 'monospace', background: '#FDE8E8', minHeight: '100vh' }}>
          <h2 style={{ color: '#C62828', marginBottom: 16 }}>
            {this.state.error.constructor.name}: {this.state.error.message}
          </h2>
          <pre style={{ fontSize: '0.75rem', color: '#333', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {this.state.error.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #EE6047', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="calls" element={<CallsPage />} />
        <Route path="calls/:id" element={<CallDetailPage />} />
        <Route path="violations" element={<ViolationsPage />} />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="policies" element={<PoliciesPage />} />
        <Route path="agents" element={<AgentPerformancePage />} />
        <Route path="audit" element={<AuditLogsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}