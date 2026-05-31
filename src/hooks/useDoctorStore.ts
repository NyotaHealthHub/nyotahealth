import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface DoctorProfile {
  _id: string;
  persistentId: string;
  fullName: string;
  licenceNumber: string;
  specialisation: string;
  facility: string;
  county: string;
  subCounty: string;
  verificationStatus: 'pending' | 'verified' | 'suspended';
  verifiedAt?: string;
  isOnline: boolean;
  lastSeenAt?: string;
}

export interface DoctorBooking {
  _id: string;
  bookingRef: string;
  patientToken: string;
  doctorId: string;
  requestedAt: string;
  scheduledFor: string;
  chiefComplaint: string;
  urgencyLevel: 'routine' | 'urgent' | 'emergency';
  submittedVitals?: {
    temperatureCelsius?: number;
    bloodPressureSystolic?: number;
    bloodPressureDiastolic?: number;
    pulseRate?: number;
    weightKg?: number;
  };
  patientNotes?: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
  isReturningPatient?: boolean;
}

export interface DoctorEncounter {
  _id: string;
  encounterId: string;
  bookingRef: string;
  patientToken: string;
  doctorId: string;
  startedAt?: string;
  finalisedAt?: string;
  status: 'awaiting' | 'in_progress' | 'finalised' | 'cancelled';
  safetyStatus?: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  submittedVitals?: {
    temperatureCelsius?: number;
    bloodPressureSystolic?: number;
    bloodPressureDiastolic?: number;
    pulseRate?: number;
    weightKg?: number;
  };
  chiefComplaint?: string;
  patientNotes?: string;
  soapNote?: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
    editedByDoctor: boolean;
    originalNote?: {
      subjective: string;
      objective: string;
      assessment: string;
      plan: string;
    };
  };
  auditSummary?: {
    kstgLandmark?: string;
    proposerFinding?: string;
    adversaryFinding?: string;
    mediatorFinding?: string;
    finalConfidence: number;
  };
  hasOverride: boolean;
}

export interface OverrideLogEvent {
  _id?: string;
  encounterId: string;
  doctorId: string;
  timestamp: string;
  aiRecommendation: string;
  kstgReference: string;
  doctorDecision: string;
  rationale: string;
  safetyStatusAtOverride: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
}

export interface GeospatialAlert {
  _id: string;
  alertId: string;
  condition: string;
  county: string;
  subCounty: string;
  caseTrend: 'spike' | 'stable' | 'declining';
  caseCount: number;
  isActive: boolean;
  issuedAt: string;
}

interface DoctorState {
  profile: DoctorProfile | null;
  bookings: DoctorBooking[];
  encounters: DoctorEncounter[];
  analytics: any | null;
  billing: any | null;
  alerts: GeospatialAlert[];
  overrides: OverrideLogEvent[];
  isOffline: boolean;
  syncStatus: 'Synced' | 'Syncing' | 'Offline' | 'Error';
  lastSyncedAt: string;
  offlineQueue: Array<{
    type: 'accept' | 'decline' | 'modify' | 'finalise' | 'cancel' | 'override';
    endpoint: string;
    body: any;
  }>;
  loading: boolean;
  errorMsg: string;

  setOfflineToggle: (offline: boolean) => void;
  fetchDoctorData: (doctorId: string) => Promise<void>;
  acceptBooking: (doctorId: string, bookingId: string) => Promise<void>;
  declineBooking: (doctorId: string, bookingId: string, reason: string) => Promise<void>;
  openEncounter: (doctorId: string, encounterId: string) => Promise<void>;
  modifyEncounter: (doctorId: string, encounterId: string, data: any) => Promise<void>;
  finaliseEncounter: (doctorId: string, encounterId: string) => Promise<void>;
  cancelEncounter: (doctorId: string, encounterId: string, reason: string) => Promise<void>;
  logOverride: (doctorId: string, override: any) => Promise<void>;
  syncOfflineQueue: (doctorId: string) => Promise<void>;
  cancelLastQueuedJob: () => void;
}

export const useDoctorStore = create<DoctorState>()(
  persist(
    (set, get) => ({
      profile: null,
      bookings: [],
      encounters: [],
      analytics: null,
      billing: null,
      alerts: [],
      overrides: [],
      isOffline: false,
      syncStatus: 'Synced',
      lastSyncedAt: new Date().toLocaleTimeString(),
      offlineQueue: [],
      loading: false,
      errorMsg: '',

      setOfflineToggle: (offline: boolean) => {
        set({
          isOffline: offline,
          syncStatus: offline ? 'Offline' : 'Synced'
        });
        if (!offline && get().offlineQueue.length > 0) {
          void get().syncOfflineQueue(get().profile?.persistentId || 'NPR-20261');
        }
      },

      fetchDoctorData: async (doctorId: string) => {
        if (get().isOffline) return;
        set({ loading: true, errorMsg: '' });
        try {
          const headers = { 'x-doctor-id': doctorId };

          const [profRes, bookRes, encRes, anaRes, billRes, alertRes] = await Promise.all([
            fetch('/api/doctor/profile', { headers }).then((r) => r.json()),
            fetch('/api/doctor/bookings', { headers }).then((r) => r.json()),
            fetch('/api/doctor/encounters', { headers }).then((r) => r.json()),
            fetch('/api/doctor/analytics', { headers }).then((r) => r.json()),
            fetch('/api/doctor/earnings', { headers }).then((r) => r.json()),
            fetch('/api/doctor/alerts', { headers }).then((r) => r.json())
          ]);

          set({
            profile: profRes.success ? profRes.profile : null,
            bookings: bookRes.success ? bookRes.bookings : [],
            encounters: encRes.success ? encRes.encounters : [],
            analytics: anaRes.success ? anaRes.analytics : null,
            billing: billRes.success ? billRes.billing : null,
            alerts: alertRes.success ? alertRes.alerts : [],
            syncStatus: 'Synced',
            lastSyncedAt: new Date().toLocaleTimeString()
          });
        } catch (err) {
          console.error('Failed to sync doctor data from backend API:', err);
          set({ syncStatus: 'Error', errorMsg: 'Offline/Sync error. Displaying cached records.' });

          // Load default rich demo data on the client if no backend or cache is available
          if (!get().profile) {
            set({
              profile: {
                _id: 'doc-amina',
                persistentId: 'NPR-20261',
                fullName: 'Dr. Amina Patel',
                licenceNumber: 'KMPDC-A123',
                specialisation: 'Internal Medicine',
                facility: 'Nyota Health Nairobi Clinic',
                county: 'Nairobi',
                subCounty: 'Ngong',
                verificationStatus: 'verified',
                isOnline: true
              },
              bookings: [
                {
                  _id: 'bk-1',
                  bookingRef: 'BK-20260528-001',
                  patientToken: 'PT-20260515-088',
                  doctorId: 'NPR-20261',
                  requestedAt: new Date().toISOString(),
                  scheduledFor: new Date().toISOString(),
                  chiefComplaint: 'Persistent headache, high fever, and severe shivering for 3 days.',
                  urgencyLevel: 'urgent',
                  submittedVitals: {
                    temperatureCelsius: 38.9,
                    bloodPressureSystolic: 122,
                    bloodPressureDiastolic: 81,
                    pulseRate: 92,
                    weightKg: 68
                  },
                  patientNotes: 'Started after a recent trip to Kisumu. Shivers are worst in the evening.',
                  status: 'pending',
                  isReturningPatient: true
                }
              ],
              encounters: [
                {
                  _id: 'enc-1',
                  encounterId: 'ENC-20260528-876',
                  bookingRef: 'BK-20260528-002',
                  patientToken: 'PT-20260520-112',
                  doctorId: 'NPR-20261',
                  status: 'awaiting',
                  submittedVitals: {
                    temperatureCelsius: 37.8,
                    bloodPressureSystolic: 115,
                    bloodPressureDiastolic: 75,
                    pulseRate: 88,
                    weightKg: 72
                  },
                  chiefComplaint: 'Severe cough, chest tightness on breathing, and short of breath.',
                  hasOverride: false
                }
              ],
              analytics: {
                latest: {
                  totalEncounters: 124,
                  finalisedEncounters: 120,
                  cancelledEncounters: 4,
                  kstgAdherenceRate: 0.94,
                  overrideCount: 7,
                  averageEncounterDurationMins: 14,
                  safetyStatusBreakdown: { stable: 85, monitor: 25, highRisk: 8, critical: 2 },
                  topConditions: [
                    { condition: 'Malaria', count: 42 },
                    { condition: 'Upper RTI', count: 31 },
                    { condition: 'Hypertension', count: 18 },
                    { condition: 'Pneumonia', count: 12 },
                    { condition: 'Diabetes', count: 7 }
                  ]
                },
                trend: [
                  { date: 'May 1', total: 4, finalised: 4, adherence: 100 },
                  { date: 'May 5', total: 6, finalised: 5, adherence: 83 },
                  { date: 'May 10', total: 5, finalised: 5, adherence: 100 },
                  { date: 'May 15', total: 8, finalised: 7, adherence: 88 },
                  { date: 'May 20', total: 7, finalised: 6, adherence: 85 },
                  { date: 'May 25', total: 9, finalised: 9, adherence: 100 }
                ]
              },
              billing: {
                entries: [
                  {
                    _id: 'bill-1',
                    encounterId: 'ENC-20260525-442',
                    patientToken: 'PT-20260510-332',
                    serviceDate: new Date('2026-05-25T14:30:00Z').toISOString(),
                    amountDue: 10000,
                    currency: 'KES',
                    paymentStatus: 'paid',
                    paidAt: new Date('2026-05-26T09:00:00Z').toISOString()
                  },
                  {
                    _id: 'bill-2',
                    encounterId: 'ENC-20260524-119',
                    patientToken: 'PT-20260512-876',
                    serviceDate: new Date('2026-05-24T11:00:00Z').toISOString(),
                    amountDue: 10000,
                    currency: 'KES',
                    paymentStatus: 'paid',
                    paidAt: new Date('2026-05-25T09:00:00Z').toISOString()
                  },
                  {
                    _id: 'bill-3',
                    encounterId: 'ENC-20260528-111',
                    patientToken: 'PT-20260515-088',
                    serviceDate: new Date('2026-05-28T10:15:00Z').toISOString(),
                    amountDue: 10000,
                    currency: 'KES',
                    paymentStatus: 'pending'
                  }
                ],
                summary: {
                  totalEarnedThisMonth: 120000,
                  totalPending: 10000,
                  totalEarnedAllTime: 1200000
                }
              },
              alerts: [
                {
                  _id: 'alert-1',
                  alertId: 'AL-KisumuKisii-Kisumu',
                  condition: 'Malaria Outbreak Alert',
                  county: 'Nairobi',
                  subCounty: 'Ngong',
                  caseTrend: 'spike',
                  caseCount: 142,
                  isActive: true,
                  issuedAt: new Date('2026-05-27T08:00:00Z').toISOString()
                }
              ],
              overrides: [
                {
                  _id: 'ov-1',
                  encounterId: 'ENC-20260520-302',
                  doctorId: 'NPR-20261',
                  timestamp: new Date('2026-05-20T11:45:00Z').toISOString(),
                  aiRecommendation: 'Symptomatic supportive therapy only. Do not prescribe antibiotics for acute viral rhinitis.',
                  kstgReference: 'KSTG-2025 Sec 4.1 Page 112',
                  doctorDecision: 'Prescribed Amoxicillin 500mg 3x daily for 5 days.',
                  rationale: 'Patient presents with thick purulent rhinorrhea, tender facial sinuses, and mild fever, indicative of secondary acute bacterial sinusitis complication.',
                  safetyStatusAtOverride: 'MONITOR'
                }
              ]
            });
          }
        } finally {
          set({ loading: false });
        }
      },

      acceptBooking: async (doctorId, bookingId) => {
        if (get().isOffline) {
          // Queue offline
          const queue = get().offlineQueue;
          queue.push({
            type: 'accept',
            endpoint: `/api/doctor/bookings/${bookingId}/accept`,
            body: {}
          });
          // Update local state optimistically
          const updatedBookings = (get().bookings || []).filter((b) => b._id !== bookingId);
          set({ bookings: updatedBookings, offlineQueue: queue });
          return;
        }

        try {
          const response = await fetch(`/api/doctor/bookings/${bookingId}/accept`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-doctor-id': doctorId }
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to accept booking.');
          }
          await get().fetchDoctorData(doctorId);
        } catch (err) {
          console.warn('API acceptBooking failed, applying local state transformation:', err);
          const booking = (get().bookings || []).find((b) => b._id === bookingId);
          const updatedBookings = (get().bookings || []).filter((b) => b._id !== bookingId);
          const updatedEncounters = [...(get().encounters || [])];
          if (booking) {
            updatedEncounters.push({
              _id: `enc-${Date.now()}`,
              encounterId: `ENC-${new Date().toISOString().slice(0,10).replace(/-/g, '')}-${Math.floor(10000 + Math.random() * 90000)}`,
              bookingRef: booking.bookingRef,
              patientToken: booking.patientToken,
              doctorId: booking.doctorId,
              status: 'awaiting',
              submittedVitals: booking.submittedVitals,
              chiefComplaint: booking.chiefComplaint,
              hasOverride: false
            } as any);
          }
          set({ bookings: updatedBookings, encounters: updatedEncounters });
        }
      },

      declineBooking: async (doctorId, bookingId, reason) => {
        if (get().isOffline) {
          const queue = get().offlineQueue;
          queue.push({
            type: 'decline',
            endpoint: `/api/doctor/bookings/${bookingId}/decline`,
            body: { reason }
          });
          const updatedBookings = (get().bookings || []).filter((b) => b._id !== bookingId);
          set({ bookings: updatedBookings, offlineQueue: queue });
          return;
        }

        try {
          const response = await fetch(`/api/doctor/bookings/${bookingId}/decline`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-doctor-id': doctorId },
            body: JSON.stringify({ reason })
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to decline booking.');
          }
          await get().fetchDoctorData(doctorId);
        } catch (err) {
          console.warn('API declineBooking failed, applying local state transformation:', err);
          const updatedBookings = (get().bookings || []).filter((b) => b._id !== bookingId);
          set({ bookings: updatedBookings });
        }
      },

      openEncounter: async (doctorId, encounterId) => {
        if (get().isOffline) {
          const queue = get().offlineQueue;
          queue.push({
            type: 'modify',
            endpoint: `/api/doctor/encounters/${encounterId}/open`,
            body: {}
          });
          // Optimistic local state update
          const updated = (get().encounters || []).map((e) => e.encounterId === encounterId ? { ...e, status: 'in_progress' } : e);
          set({ encounters: updated as any, offlineQueue: queue });
          return;
        }

        try {
          const response = await fetch(`/api/doctor/encounters/${encounterId}/open`, {
            method: 'POST',
            headers: { 'x-doctor-id': doctorId }
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to open encounter.');
          }
          await get().fetchDoctorData(doctorId);
        } catch (err) {
          console.warn('API openEncounter failed, applying local state transformation:', err);
          const updated = (get().encounters || []).map((e) =>
            e.encounterId === encounterId ? { ...e, status: 'in_progress', startedAt: new Date().toISOString() } : e
          );
          set({ encounters: updated as any });
        }
      },

      modifyEncounter: async (doctorId, encounterId, updateData) => {
        if (get().isOffline) {
          const queue = get().offlineQueue;
          queue.push({
            type: 'modify',
            endpoint: `/api/doctor/encounters/${encounterId}/modify`,
            body: updateData
          });
          const updated = (get().encounters || []).map((e) => e.encounterId === encounterId ? { ...e, ...updateData } : e);
          set({ encounters: updated as any, offlineQueue: queue });
          return;
        }

        try {
          const response = await fetch(`/api/doctor/encounters/${encounterId}/modify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-doctor-id': doctorId },
            body: JSON.stringify(updateData)
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to modify encounter.');
          }
          await get().fetchDoctorData(doctorId);
        } catch (err) {
          console.warn('API modifyEncounter failed, applying local state transformation:', err);
          const updated = (get().encounters || []).map((e) => {
            if (e.encounterId === encounterId) {
              const currentSoap = e.soapNote || { subjective: '', objective: '', assessment: '', plan: '', editedByDoctor: false };
              return {
                ...e,
                ...updateData,
                soapNote: {
                  subjective: updateData.subjective ?? currentSoap.subjective,
                  objective: updateData.objective ?? currentSoap.objective,
                  assessment: updateData.assessment ?? currentSoap.assessment,
                  plan: updateData.plan ?? currentSoap.plan,
                  editedByDoctor: true,
                  originalNote: currentSoap.editedByDoctor ? currentSoap.originalNote : {
                    subjective: currentSoap.subjective || 'Pre-evaluation subjective',
                    objective: currentSoap.objective || 'Pre-evaluation objective',
                    assessment: currentSoap.assessment || 'Pre-evaluation assessment',
                    plan: currentSoap.plan || 'Pre-evaluation plan'
                  }
                }
              };
            }
            return e;
          });
          set({ encounters: updated as any });
        }
      },

      finaliseEncounter: async (doctorId, encounterId) => {
        if (get().isOffline) {
          const queue = get().offlineQueue;
          queue.push({
            type: 'finalise',
            endpoint: `/api/doctor/encounters/${encounterId}/finalise`,
            body: {}
          });
          const updated = (get().encounters || []).map((e) => e.encounterId === encounterId ? { ...e, status: 'finalised' } : e);
          set({ encounters: updated as any, offlineQueue: queue });
          return;
        }

        try {
          const response = await fetch(`/api/doctor/encounters/${encounterId}/finalise`, {
            method: 'POST',
            headers: { 'x-doctor-id': doctorId }
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to finalise encounter.');
          }
          await get().fetchDoctorData(doctorId);
        } catch (err) {
          console.warn('API finaliseEncounter failed, applying local state transformation:', err);
          const updated = (get().encounters || []).map((e) =>
            e.encounterId === encounterId ? { ...e, status: 'finalised', finalisedAt: new Date().toISOString() } : e
          );
          
          // Seed fallback billing record locally
          const updatedBilling = get().billing ? { ...get().billing } : { entries: [], summary: { totalEarnedThisMonth: 0, totalPending: 0, totalEarnedAllTime: 0 } };
          const encounter = (get().encounters || []).find((e) => e.encounterId === encounterId);
          if (encounter) {
            updatedBilling.entries.unshift({
              _id: `bill-${Date.now()}`,
              encounterId,
              patientToken: encounter.patientToken,
              serviceDate: new Date().toISOString(),
              amountDue: 10000,
              currency: 'KES',
              paymentStatus: 'paid',
              paidAt: new Date().toISOString()
            });
            updatedBilling.summary.totalEarnedThisMonth += 10000;
            updatedBilling.summary.totalEarnedAllTime += 10000;
          }
          
          set({ encounters: updated as any, billing: updatedBilling });
        }
      },

      cancelEncounter: async (doctorId, encounterId, reason) => {
        if (get().isOffline) {
          const queue = get().offlineQueue;
          queue.push({
            type: 'cancel',
            endpoint: `/api/doctor/encounters/${encounterId}/cancel`,
            body: { reason }
          });
          const updated = (get().encounters || []).map((e) => e.encounterId === encounterId ? { ...e, status: 'cancelled' } : e);
          set({ encounters: updated as any, offlineQueue: queue });
          return;
        }

        try {
          const response = await fetch(`/api/doctor/encounters/${encounterId}/cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-doctor-id': doctorId },
            body: JSON.stringify({ reason })
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to cancel encounter.');
          }
          await get().fetchDoctorData(doctorId);
        } catch (err) {
          console.warn('API cancelEncounter failed, applying local state transformation:', err);
          const updated = (get().encounters || []).map((e) =>
            e.encounterId === encounterId ? { ...e, status: 'cancelled' } : e
          );
          set({ encounters: updated as any });
        }
      },

      logOverride: async (doctorId, overrideData) => {
        if (get().isOffline) {
          const queue = get().offlineQueue;
          queue.push({
            type: 'override',
            endpoint: `/api/doctor/encounters/${overrideData.encounterId}/override`,
            body: overrideData
          });
          const updatedLogs = [...(get().overrides || []), overrideData];
          set({ overrides: updatedLogs, offlineQueue: queue });
          return;
        }

        try {
          const response = await fetch(`/api/doctor/encounters/${overrideData.encounterId}/override`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-doctor-id': doctorId },
            body: JSON.stringify(overrideData)
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.error || 'Failed to log override.');
          }
          // Save to local list
          set({ overrides: [data.event, ...get().overrides] });
          await get().fetchDoctorData(doctorId);
        } catch (err) {
          console.warn('API logOverride failed, applying local state transformation:', err);
          const mockEvent = {
            _id: `ov-${Date.now()}`,
            timestamp: new Date().toISOString(),
            ...overrideData
          };
          set({ overrides: [mockEvent, ...get().overrides] });
        }
      },

      syncOfflineQueue: async (doctorId) => {
        const queue = get().offlineQueue;
        if (queue.length === 0) return;

        set({ syncStatus: 'Syncing' });
        try {
          for (const op of queue) {
            await fetch(op.endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-doctor-id': doctorId
              },
              body: JSON.stringify(op.body)
            });
          }
          // Clear queue and refresh
          set({ offlineQueue: [], syncStatus: 'Synced' });
          await get().fetchDoctorData(doctorId);
        } catch {
          set({ syncStatus: 'Error', errorMsg: 'Syncing failed. Re-queued operations.' });
        }
      },

      cancelLastQueuedJob: () => {
        const queue = [...get().offlineQueue];
        if (queue.length > 0) {
          queue.pop();
          set({ offlineQueue: queue });
        }
      }
    }),
    {
      name: 'nyota-health-doctor-store',
      partialize: (state) => ({
        profile: state.profile,
        bookings: state.bookings,
        encounters: state.encounters,
        analytics: state.analytics,
        billing: state.billing,
        alerts: state.alerts,
        overrides: state.overrides,
        offlineQueue: state.offlineQueue
      })
    }
  )
);
