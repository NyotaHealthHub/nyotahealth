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

        const response = await fetch(`/api/doctor/bookings/${bookingId}/accept`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-doctor-id': doctorId }
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to accept booking.');
        }
        await get().fetchDoctorData(doctorId);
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

        const response = await fetch(`/api/doctor/encounters/${encounterId}/open`, {
          method: 'POST',
          headers: { 'x-doctor-id': doctorId }
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to open encounter.');
        }
        await get().fetchDoctorData(doctorId);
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

        const response = await fetch(`/api/doctor/encounters/${encounterId}/finalise`, {
          method: 'POST',
          headers: { 'x-doctor-id': doctorId }
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to finalise encounter.');
        }
        await get().fetchDoctorData(doctorId);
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
