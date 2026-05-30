import { Navigate, Route, Routes } from 'react-router-dom';

import { ProtectedRoute, PublicRoute } from './components/layout/RouteGuards.js';
import { useAuth } from './hooks/useAuth.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.js';
import { SignInPage } from './pages/auth/SignInPage.js';
import { SignUpPage } from './pages/auth/SignUpPage.js';
import { HomePage } from './pages/HomePage.js'
import { DemoPage } from './pages/DemoPage.js'
import { PatientDashboard } from './components/dashboard/PatientDashboard.js'
import { DoctorDashboard } from './components/dashboard/DoctorDashboard.js';

function RootRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-slate-600">Loading...</div>;
  }

  return user ? <Navigate to="/dashboard" replace /> : <HomePage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route path="/demo" element={<DemoPage />} />
      <Route path="/demo/patient" element={<PatientDashboard />} />
      <Route path="/demo/doctor" element={<DoctorDashboard />} />

      <Route element={<PublicRoute />}>
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
