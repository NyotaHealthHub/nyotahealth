import assert from 'node:assert/strict';
import { describe, test, before, after } from 'node:test';
import { useDoctorStore } from '../../src/hooks/useDoctorStore.js';

// Save original global fetch
const originalFetch = globalThis.fetch;

// Tracking variables for POST requests
let lastPostUrl = '';
let lastPostPayload: any = null;

void describe('Doctor Flow Feature Suite', () => {
  before(() => {
    // Setup a unified, intelligent mock fetch that serves both GETs and POSTs dynamically
    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      const urlStr = url.toString();

      if (options?.method === 'POST') {
        lastPostUrl = urlStr;
        if (options.body) {
          lastPostPayload = JSON.parse(options.body as string);
        }
        return {
          ok: true,
          json: async () => ({
            success: true,
            event: { encounterId: 'ENC-20260528-876' },
            booking: { status: 'declined' },
            encounter: { status: 'finalised' }
          })
        } as any;
      }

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
              facility: 'Nyota Health Nairobi Clinic',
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
                bookingRef: 'BK-20260528-001',
                patientToken: 'PT-20260515-088',
                doctorId: 'NPR-20261',
                requestedAt: new Date().toISOString(),
                scheduledFor: new Date().toISOString(),
                chiefComplaint: 'Persistent shivering and severe fever',
                urgencyLevel: 'urgent',
                submittedVitals: {
                  temperatureCelsius: 38.9,
                  bloodPressureSystolic: 122,
                  bloodPressureDiastolic: 81,
                  pulseRate: 92,
                  weightKg: 68
                },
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
                chiefComplaint: 'Severe cough, chest pain, and short of breath.',
                soapNote: {
                  subjective: 'Original subjective',
                  objective: 'Original objective',
                  assessment: 'Original assessment',
                  plan: 'Original plan',
                  editedByDoctor: false
                },
                auditSummary: {
                  kstgLandmark: 'KSTG-2025 Sec 2.1 P.44',
                  proposerFinding: 'Malaria',
                  adversaryFinding: 'mRDT Missing',
                  mediatorFinding: 'Monitor closely',
                  finalConfidence: 0.91
                },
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
                totalEncounters: 124,
                finalisedEncounters: 120,
                cancelledEncounters: 4,
                kstgAdherenceRate: 0.94,
                overrideCount: 7,
                averageEncounterDurationMins: 14,
                safetyStatusBreakdown: { stable: 85, monitor: 25, highRisk: 8, critical: 2 },
                topConditions: [{ condition: 'Malaria', count: 42 }]
              },
              trend: []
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
              summary: { totalEarnedThisMonth: 120000, totalPending: 10000, totalEarnedAllTime: 1200000 }
            }
          })
        } as any;
      }

      if (urlStr.includes('/api/doctor/alerts')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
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
                issuedAt: new Date().toISOString()
              }
            ]
          })
        } as any;
      }

      return {
        ok: true,
        json: async () => ({ success: true })
      } as any;
    };
  });

  after(() => {
    globalThis.fetch = originalFetch;
  });

  void test('Onboarding profile & verified states hydrate correctly', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    const state = useDoctorStore.getState();
    assert.equal(state.profile?.persistentId, 'NPR-20261');
    assert.equal(state.profile?.verificationStatus, 'verified');
    assert.equal(state.profile?.fullName, 'Dr. Amina Patel');
  });

  void test('Booking requests panel shows returning-patient flag and accept workflows', async () => {
    const store = useDoctorStore.getState();
    // Re-hydrate state to make sure bookings list is loaded
    await store.fetchDoctorData('NPR-20261');

    assert.equal(store.bookings[0]?.bookingRef, 'BK-20260528-001');
    assert.equal(store.bookings[0]?.isReturningPatient, true);

    lastPostUrl = '';
    await store.acceptBooking('NPR-20261', 'bk-1');
    assert.ok(lastPostUrl.includes('/api/doctor/bookings/bk-1/accept'));
  });

  void test('Decline booking request triggers decline endpoint', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    lastPostUrl = '';
    lastPostPayload = null;
    await store.declineBooking('NPR-20261', 'bk-1', 'Scheduling conflict');

    assert.ok(lastPostUrl.includes('/api/doctor/bookings/bk-1/decline'));
    assert.equal(lastPostPayload.reason, 'Scheduling conflict');
  });

  void test('Encounter queue shows awaiting status and safety badges', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    assert.equal(store.encounters[0]?.encounterId, 'ENC-20260528-876');
    assert.equal(store.encounters[0]?.status, 'awaiting');

    lastPostUrl = '';
    await store.openEncounter('NPR-20261', 'ENC-20260528-876');
    assert.ok(lastPostUrl.includes('/api/doctor/encounters/ENC-20260528-876/open'));
  });

  void test('Modifying active encounter updates SOAP note and backs up original', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    lastPostUrl = '';
    lastPostPayload = null;
    const editSoap = {
      subjective: 'Modified subjective',
      objective: 'Modified objective',
      assessment: 'Modified assessment',
      plan: 'Modified plan'
    };

    await store.modifyEncounter('NPR-20261', 'ENC-20260528-876', editSoap);

    assert.ok(lastPostUrl.includes('/api/doctor/encounters/ENC-20260528-876/modify'));
    assert.equal(lastPostPayload.subjective, 'Modified subjective');
  });

  void test('Finalising encounter locks permanently and logs billing/analytics', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    lastPostUrl = '';
    await store.finaliseEncounter('NPR-20261', 'ENC-20260528-876');
    assert.ok(lastPostUrl.includes('/api/doctor/encounters/ENC-20260528-876/finalise'));
  });

  void test('Clinical override saves deviation events and rationales', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    lastPostUrl = '';
    lastPostPayload = null;
    const overrideEntry = {
      encounterId: 'ENC-20260528-876',
      aiRecommendation: 'Supportive therapy only',
      kstgReference: 'KSTG-2025 Sec 4',
      doctorDecision: 'Oral Amoxicillin',
      rationale: 'Patient presents secondary bacterial infection',
      safetyStatusAtOverride: 'MONITOR'
    };

    await store.logOverride('NPR-20261', overrideEntry);

    assert.ok(lastPostUrl.includes('/api/doctor/encounters/ENC-20260528-876/override'));
    assert.equal(lastPostPayload.rationale, 'Patient presents secondary bacterial infection');
  });

  void test('Offline queue stores and replays mutative sync sequences', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    // Enable Offline Mode
    store.setOfflineToggle(true);
    let state = useDoctorStore.getState();
    assert.equal(state.isOffline, true);

    // Queue accepting a booking offline
    await store.acceptBooking('NPR-20261', 'bk-offline-test');

    state = useDoctorStore.getState();
    assert.equal(state.offlineQueue.length, 1);
    assert.equal(state.offlineQueue[0]?.type, 'accept');

    // Restore online, triggering sync replay
    store.setOfflineToggle(false);

    // Yield to the event loop so the asynchronous synchronization completes
    await new Promise((resolve) => setTimeout(resolve, 20));

    state = useDoctorStore.getState();
    assert.equal(state.offlineQueue.length, 0); // Queue cleared on sync success!
  });
});
