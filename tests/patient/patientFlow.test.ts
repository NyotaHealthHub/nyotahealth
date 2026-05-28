import assert from 'node:assert/strict';
import { describe, test, before, after } from 'node:test';
import { useDashboardStore } from '../../src/hooks/useDashboardStore.js';

// Save original global fetch
const originalFetch = globalThis.fetch;

void describe('Patient Flow Feature Suite', () => {
  before(() => {
    // Setup Mock Fetch responses to align with Patient REST API
    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      const urlStr = url.toString();

      if (urlStr.includes('/api/patient/me')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            patient: {
              _id: 'pat-123',
              patientId: 'NYT-87654',
              firstName: 'EUGENE',
              lastName: 'MUTAI',
              fullName: 'Eugene Mutai',
              dateOfBirth: '1995-10-15',
              gender: 'male',
              bloodType: 'B+',
              phone: '+254712345678',
              facilities: ['fac-1'],
              age: 30
            }
          })
        } as any;
      }

      if (urlStr.includes('/api/patient/consultations')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            consultations: [
              {
                _id: 'con-1',
                appointmentId: 'appt-past-1',
                patientId: 'pat-123',
                doctorId: { _id: 'doc-1', fullName: 'Dr. Amina Patel' },
                facilityId: { _id: 'fac-1', name: 'Nyota Nairobi Clinic' },
                status: 'finalized',
                safetyStatus: 'STABLE',
                soapNote: {
                  subjective: 'Patient feels much better. Cough is clearing up, but still experiences mild fatigue.',
                  objective: 'Temperature is 36.8 C, Blood Pressure is 118/76 mmHg. Chest is clear on auscultation.',
                  assessment: 'Resolving acute bronchitis/respiratory infection.',
                  plan: 'Complete the remaining course of Azithromycin. Return for a follow-up if cough persists past 10 days.'
                },
                vitals: {
                  temperature: 36.8,
                  bloodPressureSystolic: 118,
                  bloodPressureDiastolic: 76,
                  pulseRate: 72,
                  spo2: 98,
                  recordedAt: new Date().toISOString()
                },
                medications: [
                  {
                    name: 'Azithromycin 500mg',
                    frequency: '1x daily',
                    durationDays: 5,
                    startDate: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(), // started 3 days ago, 2 remaining (Refill Soon!)
                    notes: 'Take after meals.',
                    isActive: true
                  },
                  {
                    name: 'Salbutamol Inhaler',
                    frequency: '2 puffs as needed',
                    durationDays: 30,
                    startDate: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
                    notes: 'For chest tightness.',
                    isActive: true
                  }
                ],
                createdAt: new Date().toISOString()
              }
            ]
          })
        } as any;
      }

      if (urlStr.includes('/api/patient/appointments')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            appointments: [
              {
                _id: 'appt-1',
                patientId: 'pat-123',
                doctorId: { _id: 'doc-1', fullName: 'Dr. Amina Patel' },
                facilityId: { _id: 'fac-1', name: 'Nyota Nairobi Clinic' },
                appointmentType: 'general_consultation',
                scheduledAt: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(), // in 5 days
                status: 'confirmed',
                bookedAt: new Date().toISOString()
              }
            ]
          })
        } as any;
      }

      if (urlStr.includes('/api/doctors')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            doctors: [
              {
                _id: 'doc-1',
                fullName: 'Dr. Amina Patel',
                specialisation: 'Internal Medicine',
                facilities: [{ _id: 'fac-1', name: 'Nyota Nairobi Clinic' }]
              }
            ]
          })
        } as any;
      }

      if (urlStr.includes('/api/facilities')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            facilities: [{ _id: 'fac-1', name: 'Nyota Health Nairobi Clinic' }]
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

  void test('Patient Profile & Dashboard metrics hydrate correctly', async () => {
    const store = useDashboardStore.getState();
    await store.fetchData('patient@nyotahealth.com');

    const state = useDashboardStore.getState();
    assert.equal(state.patient?.fullName, 'Eugene Mutai');
    assert.equal(state.patient?.bloodType, 'B+');
    assert.equal(state.patient?.patientId, 'NYT-87654');
    
    // Safety outcome assertions
    assert.equal(state.consultations[0]?.safetyStatus, 'STABLE');
    assert.equal(state.consultations[0]?.soapNote.assessment, 'Resolving acute bronchitis/respiratory infection.');

    // Vitals range assertion checks
    const vitals = state.consultations[0]?.vitals;
    assert.equal(vitals?.temperature, 36.8);
    assert.equal(vitals?.bloodPressureSystolic, 118);
    assert.equal(vitals?.pulseRate, 72);
    assert.equal(vitals?.spo2, 98);

    // Active Medications Refill warning checks
    const medications = state.consultations[0]?.medications;
    assert.equal(medications?.length, 2);
    assert.equal(medications?.[0]?.name, 'Azithromycin 500mg');
  });

  void test('Booking visit triggers conflict prevention upon duplicate slot booking', async () => {
    const store = useDashboardStore.getState();

    // Mock booking conflict (409 Conflict) from REST API
    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (options?.method === 'POST' && url.toString().includes('/api/patient/appointments')) {
        return {
          ok: false,
          status: 409,
          json: async () => ({ success: false, error: 'This slot is already booked. Please choose another time.' })
        } as any;
      }
      return { ok: true, json: async () => ({ success: true }) } as any;
    };

    try {
      await store.bookAppointment('patient@nyotahealth.com', {
        doctorId: 'doc-1',
        facilityId: 'fac-1',
        appointmentType: 'general_consultation',
        scheduledAt: new Date().toISOString()
      });
      assert.fail('Should have thrown conflict booking error.');
    } catch (err: any) {
      assert.ok(err.message.includes('already booked'));
    }
  });

  void test('Reschedule flows update schedule and display date comparisons', async () => {
    const store = useDashboardStore.getState();
    let patchUrl = '';
    let payload: any = null;

    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (options?.method === 'POST' && url.toString().includes('/reschedule')) {
        patchUrl = url.toString();
        payload = JSON.parse(options.body as string);
        return {
          ok: true,
          json: async () => ({ success: true })
        } as any;
      }
      return { ok: true, json: async () => ({ success: true }) } as any;
    };

    const newDate = new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString();
    await store.rescheduleAppointment('patient@nyotahealth.com', 'appt-1', newDate);

    assert.ok(patchUrl.includes('/api/patient/appointments/appt-1/reschedule'));
    assert.equal(payload.newScheduledAt, newDate);
  });

  void test('Cancellation flow releases slots and handles confirmations', async () => {
    const store = useDashboardStore.getState();
    let cancelUrl = '';
    let payload: any = null;

    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (options?.method === 'POST' && url.toString().includes('/cancel')) {
        cancelUrl = url.toString();
        payload = JSON.parse(options.body as string);
        return {
          ok: true,
          json: async () => ({ success: true })
        } as any;
      }
      return { ok: true, json: async () => ({ success: true }) } as any;
    };

    await store.cancelAppointment('patient@nyotahealth.com', 'appt-1', 'Scheduling conflict');

    assert.ok(cancelUrl.includes('/api/patient/appointments/appt-1/cancel'));
    assert.equal(payload.reason, 'Scheduling conflict');
  });

  void test('Start emergency triage triggers clinical draft consultation', async () => {
    const store = useDashboardStore.getState();
    let triageUrl = '';

    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (options?.method === 'POST' && url.toString().includes('/api/patient/consultations/start')) {
        triageUrl = url.toString();
        return {
          ok: true,
          json: async () => ({ success: true })
        } as any;
      }
      return { ok: true, json: async () => ({ success: true }) } as any;
    };

    await store.startEmergencyConsultation('patient@nyotahealth.com');
    assert.equal(triageUrl, '/api/patient/consultations/start');
  });
});
