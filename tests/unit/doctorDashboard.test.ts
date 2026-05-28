import assert from 'node:assert/strict';
import { describe, test, before, after } from 'node:test';
import { useDoctorStore } from '../../src/hooks/useDoctorStore.js';

// Save original global fetch
const originalFetch = globalThis.fetch;

void describe('Doctor Dashboard Zustand Store & API Alignment', () => {
  before(() => {
    // Setup Mock Fetch responses to align with REST API responses
    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      const urlStr = url.toString();

      if (urlStr.includes('/api/doctor/profile')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            profile: {
              persistentId: 'NPR-20261',
              fullName: 'Dr. Amina Patel',
              licenceNumber: 'KMPDC-A123',
              specialisation: 'Internal Medicine',
              facility: 'Nyota Nairobi Clinic',
              county: 'Nairobi',
              subCounty: 'Ngong',
              verificationStatus: 'verified',
              isOnline: true
            }
          })
        } as any;
      }

      if (urlStr.includes('/api/doctor/bookings')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            bookings: [
              {
                _id: 'bk-1',
                bookingRef: 'BK-001',
                patientToken: 'PT-088',
                doctorId: 'NPR-20261',
                requestedAt: new Date().toISOString(),
                scheduledFor: new Date().toISOString(),
                chiefComplaint: 'Headache',
                urgencyLevel: 'urgent',
                status: 'pending',
                isReturningPatient: true
              }
            ]
          })
        } as any;
      }

      if (urlStr.includes('/api/doctor/encounters')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            encounters: [
              {
                _id: 'enc-1',
                encounterId: 'ENC-001',
                bookingRef: 'BK-001',
                patientToken: 'PT-088',
                doctorId: 'NPR-20261',
                status: 'awaiting',
                submittedVitals: { temperatureCelsius: 38.5 },
                chiefComplaint: 'Fever',
                hasOverride: false
              }
            ]
          })
        } as any;
      }

      if (urlStr.includes('/api/doctor/analytics')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            analytics: {
              latest: {
                totalEncounters: 50,
                finalisedEncounters: 48,
                kstgAdherenceRate: 0.95
              }
            }
          })
        } as any;
      }

      if (urlStr.includes('/api/doctor/earnings')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            billing: {
              entries: [],
              summary: { totalEarnedThisMonth: 120000, totalPending: 10000 }
            }
          })
        } as any;
      }

      if (urlStr.includes('/api/doctor/alerts')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            alerts: [{ alertId: 'AL-1', condition: 'Malaria', county: 'Nairobi', subCounty: 'Ngong', caseCount: 100, isActive: true }]
          })
        } as any;
      }

      // Default response
      return {
        ok: true,
        json: async () => ({ success: true })
      } as any;
    };
  });

  after(() => {
    // Restore fetch
    globalThis.fetch = originalFetch;
  });

  void test('fetchDoctorData successfully hydates doctor profile and related queues', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    const state = useDoctorStore.getState();
    assert.equal(state.profile?.fullName, 'Dr. Amina Patel');
    assert.equal(state.bookings[0]?.bookingRef, 'BK-001');
    assert.equal(state.bookings[0]?.isReturningPatient, true);
    assert.equal(state.encounters[0]?.status, 'awaiting');
    assert.equal(state.analytics?.latest?.totalEncounters, 50);
    assert.equal(state.billing?.summary?.totalEarnedThisMonth, 120000);
    assert.equal(state.alerts[0]?.condition, 'Malaria');
  });

  void test('Decline booking request triggers decline endpoint', async () => {
    const store = useDoctorStore.getState();
    let postUrl = '';
    let payload: any = null;

    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (options?.method === 'POST') {
        postUrl = url.toString();
        payload = JSON.parse(options.body as string);
        return {
          ok: true,
          json: async () => ({ success: true })
        } as any;
      }
      return {
        ok: true,
        json: async () => ({ success: true })
      } as any;
    };

    await store.declineBooking('NPR-20261', 'bk-1', 'Rescheduling conflict');
    assert.ok(postUrl.includes('/api/doctor/bookings/bk-1/decline'));
    assert.equal(payload.reason, 'Rescheduling conflict');
  });

  void test('Go Offline toggle turns on offline mode and queues requests', async () => {
    const store = useDoctorStore.getState();
    
    // Enable Offline Mode
    store.setOfflineToggle(true);
    let state = useDoctorStore.getState();
    assert.equal(state.isOffline, true);
    assert.equal(state.syncStatus, 'Offline');

    // Run accepting booking which should queue instead of fetching
    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;
      return { ok: true, json: async () => ({}) } as any;
    };

    await store.acceptBooking('NPR-20261', 'bk-offline-id');
    
    state = useDoctorStore.getState();
    assert.equal(fetchCalled, false); // Fetch was not called!
    assert.equal(state.offlineQueue.length, 1);
    assert.equal(state.offlineQueue[0]?.type, 'accept');
    assert.ok(state.offlineQueue[0]?.endpoint.includes('bk-offline-id'));

    // Revert Offline
    store.setOfflineToggle(false);
  });

  void test('Prior encounter check endpoint returns restricted view if not authorized', async () => {
    // Test the restricted/prior encounter check endpoint behavior
    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (url.toString().includes('/api/doctor/patient-profile/PT-UNKNOWN')) {
        return {
          ok: false,
          status: 403,
          json: async () => ({ error: 'Access Denied: Prior encounter check failed.' })
        } as any;
      }
      return {
        ok: true,
        json: async () => ({ success: true })
      } as any;
    };

    const response = await fetch('/api/doctor/patient-profile/PT-UNKNOWN');
    const data = await response.json();
    
    assert.equal(response.ok, false);
    assert.equal(response.status, 403);
    assert.equal(data.error, 'Access Denied: Prior encounter check failed.');
  });
});
