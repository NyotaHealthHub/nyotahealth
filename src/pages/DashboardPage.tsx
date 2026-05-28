import { useAuth } from '../hooks/useAuth.js';
import { PatientDashboard } from '../components/dashboard/PatientDashboard.js';
import { DoctorDashboard } from '../components/dashboard/DoctorDashboard.js';

/**
 * Orchestrator Dashboard Page
 * Separation of Concerns (SOLID principles):
 * 1. Delegation: Directs user to the correct role-specific dashboard.
 * 2. Simplicity: Avoids giant monolithic state-containers.
 */
export function DashboardPage() {
  const { role } = useAuth();

  if (role === 'doctor') {
    return <DoctorDashboard />;
  }

  return <PatientDashboard />;
}
