import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Patient {
  _id: string;
  patientId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  bloodType?: string;
  phone?: string;
  facilities: string[];
  age: number;
}

export interface Doctor {
  _id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  title: string;
  specialisation: string;
  licenseNumber: string;
  facilities: any[];
}

export interface Appointment {
  _id: string;
  patientId: string;
  doctorId: any;
  facilityId: any;
  appointmentType: 'general_consultation' | 'follow_up' | 'lab_review' | 'specialist' | 'emergency';
  scheduledAt: string;
  durationMins: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  bookedAt: string;
  cancellationReason?: string;
  rescheduleHistory?: any[];
}

export interface Medication {
  name: string;
  frequency: string;
  durationDays: number;
  startDate: string;
  notes?: string;
  isActive: boolean;
}

export interface Consultation {
  _id: string;
  appointmentId: string;
  patientId: string;
  doctorId: any;
  facilityId: any;
  status: 'draft' | 'finalized';
  safetyStatus: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  soapNote: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  vitals: {
    temperature?: number;
    bloodPressureSystolic?: number;
    bloodPressureDiastolic?: number;
    pulseRate?: number;
    spo2?: number;
    weight?: number;
    height?: number;
    recordedAt: string;
  };
  medications?: Medication[];
  createdAt: string;
}

interface DashboardState {
  patient: Patient | null;
  consultations: Consultation[];
  appointments: Appointment[];
  doctors: Doctor[];
  facilities: any[];
  loading: boolean;
  syncError: string;
  fetchData: (email: string) => Promise<void>;
  bookAppointment: (email: string, booking: { doctorId: string; facilityId: string; appointmentType: string; scheduledAt: string }) => Promise<void>;
  rescheduleAppointment: (email: string, appointmentId: string, newScheduledAt: string) => Promise<void>;
  cancelAppointment: (email: string, appointmentId: string, reason: string) => Promise<void>;
  startEmergencyConsultation: (email: string) => Promise<void>;
}

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      patient: null,
      consultations: [],
      appointments: [],
      doctors: [],
      facilities: [],
      loading: false,
      syncError: '',

      fetchData: async (email: string) => {
        set({ loading: true, syncError: '' });
        try {
          const headers = {
            'Content-Type': 'application/json',
            'x-user-email': email
          };

          const [patRes, conRes, apptRes, docRes, facRes] = await Promise.all([
            fetch('/api/patient/me', { headers }).then((r) => r.json()),
            fetch('/api/patient/consultations', { headers }).then((r) => r.json()),
            fetch('/api/patient/appointments', { headers }).then((r) => r.json()),
            fetch('/api/doctors', { headers }).then((r) => r.json()),
            fetch('/api/facilities', { headers }).then((r) => r.json())
          ]);

          set({
            patient: patRes.success ? patRes.patient : null,
            consultations: conRes.success ? conRes.consultations : [],
            appointments: apptRes.success ? apptRes.appointments : [],
            doctors: docRes.success ? docRes.doctors : [],
            facilities: facRes.success ? facRes.facilities : [],
            syncError: ''
          });
        } catch (err) {
          console.error('Failed to sync state from backend API:', err);
          set({ syncError: 'Failed to sync. Displaying cached medical records.' });
        } finally {
          set({ loading: false });
        }
      },

      bookAppointment: async (email, booking) => {
        const response = await fetch('/api/patient/appointments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-email': email
          },
          body: JSON.stringify(booking)
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Booking failed.');
        }
        await get().fetchData(email);
      },

      rescheduleAppointment: async (email, appointmentId, newScheduledAt) => {
        const response = await fetch(`/api/patient/appointments/${appointmentId}/reschedule`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-email': email
          },
          body: JSON.stringify({ newScheduledAt })
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Reschedule failed.');
        }
        await get().fetchData(email);
      },

      cancelAppointment: async (email, appointmentId, reason) => {
        const response = await fetch(`/api/patient/appointments/${appointmentId}/cancel`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-email': email
          },
          body: JSON.stringify({ reason })
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Cancellation failed.');
        }
        await get().fetchData(email);
      },

      startEmergencyConsultation: async (email) => {
        const response = await fetch('/api/patient/consultations/start', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-email': email
          }
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to request emergency care.');
        }
        await get().fetchData(email);
      }
    }),
    {
      name: 'nyota-health-dashboard-store', // key for localStorage
      partialize: (state) => ({
        patient: state.patient,
        consultations: state.consultations,
        appointments: state.appointments,
        doctors: state.doctors,
        facilities: state.facilities
      }) // only persist cached data, not loading states or error strings
    }
  )
);
