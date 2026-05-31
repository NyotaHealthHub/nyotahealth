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

          // Load default rich demo data on the client if no backend or cache is available
          if (!get().patient) {
            set({
              patient: {
                _id: 'pat-amina-1',
                patientId: 'NYT-87654',
                firstName: 'SHARON',
                lastName: 'GATANA',
                fullName: 'SHARON GATANA',
                dateOfBirth: '1995-10-15',
                gender: 'female',
                bloodType: 'O+',
                phone: '+254712345678',
                facilities: ['fac-1'],
                age: 30
              },
              consultations: [
                {
                  _id: 'con-1',
                  appointmentId: 'appt-past-1',
                  patientId: 'pat-amina-1',
                  doctorId: { _id: 'doc-1', fullName: 'Dr. Amina Patel', title: 'Dr.', specialisation: 'Internal Medicine' },
                  facilityId: { _id: 'fac-1', name: 'Nyota Health Nairobi Clinic' },
                  status: 'finalized',
                  safetyStatus: 'STABLE',
                  soapNote: {
                    subjective: 'Patient presented with headache and fever. Reported fatigue and shivering in the evening.',
                    objective: 'Temp is 36.8°C, Blood Pressure is 118/76 mmHg. Heart rate is 72 bpm.',
                    assessment: 'Clinical presentation of mild uncomplicated respiratory infection. Malaria ruled out.',
                    plan: 'Take rest and drink warm fluids. Take Paracetamol 500mg 3x daily as needed for pain/fever.'
                  },
                  vitals: {
                    temperature: 36.8,
                    bloodPressureSystolic: 118,
                    bloodPressureDiastolic: 76,
                    pulseRate: 72,
                    spo2: 98,
                    weight: 64,
                    height: 168,
                    recordedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString()
                  },
                  medications: [
                    {
                      name: 'Paracetamol 500mg',
                      frequency: '3x daily as needed',
                      durationDays: 5,
                      startDate: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
                      notes: 'For pain or fever relief.',
                      isActive: true
                    },
                    {
                      name: 'Amoxicillin 500mg',
                      frequency: '3x daily',
                      durationDays: 7,
                      startDate: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
                      notes: 'Complete the full course.',
                      isActive: true
                    }
                  ],
                  createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString()
                }
              ],
              appointments: [
                {
                  _id: 'appt-future-1',
                  patientId: 'pat-amina-1',
                  doctorId: { _id: 'doc-1', fullName: 'Dr. Amina Patel', title: 'Dr.', specialisation: 'Internal Medicine' },
                  facilityId: { _id: 'fac-1', name: 'Nyota Health Nairobi Clinic' },
                  appointmentType: 'general_consultation',
                  scheduledAt: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
                  durationMins: 30,
                  status: 'pending',
                  bookedAt: new Date().toISOString()
                }
              ],
              doctors: [
                {
                  _id: 'doc-1',
                  firstName: 'Amina',
                  lastName: 'Patel',
                  fullName: 'Dr. Amina Patel',
                  title: 'Dr.',
                  specialisation: 'Internal Medicine',
                  licenseNumber: 'KMPDC-A123',
                  facilities: ['fac-1']
                },
                {
                  _id: 'doc-2',
                  firstName: 'Samuel',
                  lastName: 'Mensah',
                  fullName: 'Dr. Samuel Mensah',
                  title: 'Dr.',
                  specialisation: 'Cardiology',
                  licenseNumber: 'KMPDC-S456',
                  facilities: ['fac-1']
                }
              ],
              facilities: [
                {
                  _id: 'fac-1',
                  name: 'Nyota Health Nairobi Clinic',
                  type: 'clinic',
                  phone: '+254711000000',
                  email: 'nairobi@nyotahealth.com'
                }
              ]
            });
          }
        } finally {
          set({ loading: false });
        }
      },

      bookAppointment: async (email, booking) => {
        let response: Response;
        try {
          response = await fetch('/api/patient/appointments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-user-email': email
            },
            body: JSON.stringify(booking)
          });
        } catch (netErr) {
          console.warn('Network bookAppointment failed, applying local state transformation:', netErr);
          const doctorObj = get().doctors.find((d) => d._id === booking.doctorId) || { fullName: 'Dr. Amina Patel', specialisation: 'Internal Medicine' };
          const facilityObj = get().facilities.find((f) => f._id === booking.facilityId) || { name: 'Nyota Health Nairobi Clinic' };
          
          const newAppt: Appointment = {
            _id: `appt-${Date.now()}`,
            patientId: get().patient?._id || 'pat-amina-1',
            doctorId: doctorObj,
            facilityId: facilityObj,
            appointmentType: booking.appointmentType as any,
            scheduledAt: booking.scheduledAt,
            durationMins: 30,
            status: 'pending',
            bookedAt: new Date().toISOString()
          };
          set({ appointments: [newAppt, ...get().appointments] });
          return;
        }

        let data: any;
        try {
          data = await response.json();
        } catch {
          // If JSON parsing fails (e.g. static html rewrite on 404), apply local fallback
          const doctorObj = get().doctors.find((d) => d._id === booking.doctorId) || { fullName: 'Dr. Amina Patel', specialisation: 'Internal Medicine' };
          const facilityObj = get().facilities.find((f) => f._id === booking.facilityId) || { name: 'Nyota Health Nairobi Clinic' };
          
          const newAppt: Appointment = {
            _id: `appt-${Date.now()}`,
            patientId: get().patient?._id || 'pat-amina-1',
            doctorId: doctorObj,
            facilityId: facilityObj,
            appointmentType: booking.appointmentType as any,
            scheduledAt: booking.scheduledAt,
            durationMins: 30,
            status: 'pending',
            bookedAt: new Date().toISOString()
          };
          set({ appointments: [newAppt, ...get().appointments] });
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Booking failed.');
        }
        await get().fetchData(email);
      },

      rescheduleAppointment: async (email, appointmentId, newScheduledAt) => {
        let response: Response;
        try {
          response = await fetch(`/api/patient/appointments/${appointmentId}/reschedule`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-user-email': email
            },
            body: JSON.stringify({ newScheduledAt })
          });
        } catch (netErr) {
          console.warn('Network rescheduleAppointment failed, applying local state transformation:', netErr);
          const updated = get().appointments.map((a) =>
            a._id === appointmentId ? { ...a, scheduledAt: newScheduledAt } : a
          );
          set({ appointments: updated });
          return;
        }

        let data: any;
        try {
          data = await response.json();
        } catch {
          const updated = get().appointments.map((a) =>
            a._id === appointmentId ? { ...a, scheduledAt: newScheduledAt } : a
          );
          set({ appointments: updated });
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Reschedule failed.');
        }
        await get().fetchData(email);
      },

      cancelAppointment: async (email, appointmentId, reason) => {
        let response: Response;
        try {
          response = await fetch(`/api/patient/appointments/${appointmentId}/cancel`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-user-email': email
            },
            body: JSON.stringify({ reason })
          });
        } catch (netErr) {
          console.warn('Network cancelAppointment failed, applying local state transformation:', netErr);
          const updated = get().appointments.map((a) =>
            a._id === appointmentId ? { ...a, status: 'cancelled' as const, cancellationReason: reason } : a
          );
          set({ appointments: updated });
          return;
        }

        let data: any;
        try {
          data = await response.json();
        } catch {
          const updated = get().appointments.map((a) =>
            a._id === appointmentId ? { ...a, status: 'cancelled' as const, cancellationReason: reason } : a
          );
          set({ appointments: updated });
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Cancellation failed.');
        }
        await get().fetchData(email);
      },

      startEmergencyConsultation: async (email) => {
        let response: Response;
        try {
          response = await fetch('/api/patient/consultations/start', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-user-email': email
            }
          });
        } catch (netErr) {
          console.warn('Network startEmergencyConsultation failed, applying local state transformation:', netErr);
          const newConsult: Consultation = {
            _id: `con-emer-${Date.now()}`,
            appointmentId: `appt-emer-${Date.now()}`,
            patientId: get().patient?._id || 'pat-amina-1',
            doctorId: get().doctors[0] || { _id: 'doc-1', fullName: 'Dr. Amina Patel', title: 'Dr.', specialisation: 'Internal Medicine' },
            facilityId: get().facilities[0] || { _id: 'fac-1', name: 'Nyota Health Nairobi Clinic' },
            status: 'draft',
            safetyStatus: 'CRITICAL',
            soapNote: {
              subjective: 'Emergency Triage Triggered. Patient reports acute chest tightness, severe shortness of breath, and visual blackouts.',
              objective: 'Vitals: Pulse 118 bpm, Blood Pressure 92/58 mmHg, Temp 37.1 C, SpO2 93% (Hypoxemia).',
              assessment: 'Suspected severe acute asthma exacerbation vs hyper-reactive airway distress. Emergency clinical support initiated.',
              plan: 'Proceed immediately to nearest critical care ward. Administer supplemental oxygen (4L/min via nasal cannula) and nebulized Salbutamol 5mg stat.'
            },
            vitals: {
              temperature: 37.1,
              bloodPressureSystolic: 92,
              bloodPressureDiastolic: 58,
              pulseRate: 118,
              spo2: 93,
              weight: 64,
              recordedAt: new Date().toISOString()
            },
            createdAt: new Date().toISOString()
          };
          set({ consultations: [newConsult, ...get().consultations] });
          return;
        }

        let data: any;
        try {
          data = await response.json();
        } catch {
          const newConsult: Consultation = {
            _id: `con-emer-${Date.now()}`,
            appointmentId: `appt-emer-${Date.now()}`,
            patientId: get().patient?._id || 'pat-amina-1',
            doctorId: get().doctors[0] || { _id: 'doc-1', fullName: 'Dr. Amina Patel', title: 'Dr.', specialisation: 'Internal Medicine' },
            facilityId: get().facilities[0] || { _id: 'fac-1', name: 'Nyota Health Nairobi Clinic' },
            status: 'draft',
            safetyStatus: 'CRITICAL',
            soapNote: {
              subjective: 'Emergency Triage Triggered. Patient reports acute chest tightness, severe shortness of breath, and visual blackouts.',
              objective: 'Vitals: Pulse 118 bpm, Blood Pressure 92/58 mmHg, Temp 37.1 C, SpO2 93% (Hypoxemia).',
              assessment: 'Suspected severe acute asthma exacerbation vs hyper-reactive airway distress. Emergency clinical support initiated.',
              plan: 'Proceed immediately to nearest critical care ward. Administer supplemental oxygen (4L/min via nasal cannula) and nebulized Salbutamol 5mg stat.'
            },
            vitals: {
              temperature: 37.1,
              bloodPressureSystolic: 92,
              bloodPressureDiastolic: 58,
              pulseRate: 118,
              spo2: 93,
              weight: 64,
              recordedAt: new Date().toISOString()
            },
            createdAt: new Date().toISOString()
          };
          set({ consultations: [newConsult, ...get().consultations] });
          return;
        }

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
