import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import DevTokens from './pages/DevTokens';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AttendanceMarking from './pages/AttendanceMarking';
import CSVImport from './pages/CSVImport';
import MaterialsManager from './pages/MaterialsManager';
import StudentHistory from './pages/StudentHistory';
import Forbidden from './pages/Forbidden';
import AppLayout from './components/Layout/AppLayout';
import RoleGuard from './components/RoleGuard';

// Placeholder components for future phases
const Placeholder = ({ title }) => (
  <div className="space-y-6">
    <h1 className="text-display-md text-fg-primary">{title}</h1>
    <div className="bg-surface bg-card-gradient border border-border-subtle rounded-2xl p-8 min-h-[400px] flex items-center justify-center">
      <p className="text-fg-secondary italic">Building Phase 4 - Advanced Analytics...</p>
    </div>
  </div>
);

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/403" element={<Forbidden />} />
        <Route path="/dev-tokens" element={<DevTokens />} />

        {/* Authenticated Mentor Routes */}
        <Route path="/" element={
          <RoleGuard allowedRoles={['mentor']}>
            <AppLayout />
          </RoleGuard>
        }>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="attendance" element={<AttendanceMarking />} />
          <Route path="history" element={<StudentHistory />} />
          <Route path="materials" element={<MaterialsManager />} />
          <Route path="upload" element={<CSVImport />} />
        </Route>

        {/* Authenticated Student Routes */}
        <Route path="/me" element={
          <RoleGuard allowedRoles={['student']}>
            <AppLayout />
          </RoleGuard>
        }>
          <Route index element={<Navigate to="/me/attendance" replace />} />
          <Route path="attendance" element={<Placeholder title="My Attendance" />} />
          <Route path="upcoming" element={<Placeholder title="Upcoming Sessions" />} />
          <Route path="materials" element={<Placeholder title="Study Materials" />} />
        </Route>

        {/* Change Password Placeholder */}
        <Route path="/change-password" element={
          <div className="app-main flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-surface p-10 rounded-2xl border border-border-subtle">
              <h1 className="text-h1 mb-4">Update Password</h1>
              <p className="text-fg-secondary mb-6">Since this is your first login, please update your password.</p>
              <button onClick={() => window.location.href = '/me/attendance'} className="w-full bg-fg-primary text-void py-3 rounded-md">Continue to Portal</button>
            </div>
          </div>
        } />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
