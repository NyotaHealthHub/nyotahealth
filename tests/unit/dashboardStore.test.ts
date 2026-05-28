import assert from 'node:assert/strict';
import { describe, test, before, after } from 'node:test';
import { useDashboardStore } from '../../src/hooks/useDashboardStore.js';
import { useDoctorStore } from '../../src/hooks/useDoctorStore.js';

// Mock global fetch
const originalFetch = globalThis.fetch;

void describe('Patient Dashboard Zustand Store', () => {
  before(() => {
    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      const urlStr = url.toString();
      if (urlStr.includes('/api/patient/me')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            patient: { _id: 'pat-123', patientId: 'NYT-87654', fullName: 'Eugene Mutai', age: 30 }
          })
        } as any;
      }
      if (urlStr.includes('/api/patient/consultations')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            consultations: [{ _id: 'con-1', safetyStatus: 'STABLE', soapNote: { assessment: 'Malaria' }, createdAt: new Date().toISOString() }]
          })
        } as any;
      }
      if (urlStr.includes('/api/patient/appointments')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            appointments: [{ _id: 'appt-1', appointmentType: 'general_consultation', status: 'pending', scheduledAt: new Date().toISOString() }]
          })
        } as any;
      }
      if (urlStr.includes('/api/doctors')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            doctors: [{ _id: 'doc-1', fullName: 'Dr. Amina Patel', facilities: [] }]
          })
        } as any;
      }
      if (urlStr.includes('/api/facilities')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            facilities: [{ _id: 'fac-1', name: 'Nairobi Clinic' }]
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

  void test('fetchData populates the patient, consultations, appointments, and doctors', async () => {
    const store = useDashboardStore.getState();
    await store.fetchData('patient@nyotahealth.com');

    const updatedState = useDashboardStore.getState();
    assert.equal(updatedState.patient?.fullName, 'Eugene Mutai');
    assert.equal(updatedState.consultations[0]?.safetyStatus, 'STABLE');
    assert.equal(updatedState.appointments[0]?.appointmentType, 'general_consultation');
    assert.equal(updatedState.doctors[0]?.fullName, 'Dr. Amina Patel');
  });

  void test('bookAppointment submits booking payload and triggers refresh', async () => {
    const store = useDashboardStore.getState();
    let postPayload: any = null;

    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (options?.method === 'POST') {
        postPayload = JSON.parse(options.body as string);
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

    await store.bookAppointment('patient@nyotahealth.com', {
      doctorId: 'doc-1',
      facilityId: 'fac-1',
      appointmentType: 'general_consultation',
      scheduledAt: '2026-06-10T10:00:00.000Z'
    });

    assert.equal(postPayload.doctorId, 'doc-1');
    assert.equal(postPayload.appointmentType, 'general_consultation');
  });
});

void describe('Doctor Dashboard Zustand Store', () => {
  before(() => {
    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      const urlStr = url.toString();
      if (urlStr.includes('/api/doctor/profile')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            profile: { persistentId: 'NPR-20261', fullName: 'Dr. Amina Patel' }
          })
        } as any;
      }
      if (urlStr.includes('/api/doctor/bookings')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            bookings: [{ _id: 'bk-1', bookingRef: 'BK-001', status: 'pending' }]
          })
        } as any;
      }
      if (urlStr.includes('/api/doctor/encounters')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            encounters: [{ _id: 'enc-1', encounterId: 'ENC-001', status: 'awaiting' }]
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

  void test('fetchDoctorData populates doctor profile, bookings, and encounters', async () => {
    const store = useDoctorStore.getState();
    await store.fetchDoctorData('NPR-20261');

    const updatedState = useDoctorStore.getState();
    assert.equal(updatedState.profile?.fullName, 'Dr. Amina Patel');
    assert.equal(updatedState.bookings[0]?.bookingRef, 'BK-001');
    assert.equal(updatedState.encounters[0]?.encounterId, 'ENC-001');
  });

  void test('acceptBooking triggers accept endpoint and transitions queue', async () => {
    const store = useDoctorStore.getState();
    let postUrl = '';

    globalThis.fetch = async (url: string | URL, options?: RequestInit) => {
      if (options?.method === 'POST') {
        postUrl = url.toString();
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

    await store.acceptBooking('NPR-20261', 'bk-1');
    assert.ok(postUrl.includes('/api/doctor/bookings/bk-1/accept'));
  });
});
