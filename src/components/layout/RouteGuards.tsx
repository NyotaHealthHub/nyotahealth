import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth.js';

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-slate-600">Loading...</div>;
  }

  return user ? <Outlet /> : <Navigate to="/signin" replace />;
}

export function PublicRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-slate-600">Loading...</div>;
  }

  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
