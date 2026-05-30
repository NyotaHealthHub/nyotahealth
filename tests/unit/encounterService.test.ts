import assert from 'node:assert/strict';
import { describe, test, before, after } from 'node:test';

import { encounterService } from '../../src/services/doctor/encounterService.js';
import { Encounter } from '../../src/models/doctor/Encounter.js';
import { Booking } from '../../src/models/doctor/Booking.js';
import { Patient } from '../../src/models/doctor/Patient.js';

// Save original Mongoose methods to restore later
const originalEncounterFindOne = Encounter.findOne;
const originalEncounterFind = Encounter.find;
const originalBookingFindOne = Booking.findOne;
const originalPatientFindOne = Patient.findOne;

void describe('Doctor Encounter Service Unit Tests', () => {
  after(() => {
    // Restore original Mongoose methods
    Encounter.findOne = originalEncounterFindOne;
    Encounter.find = originalEncounterFind;
    Booking.findOne = originalBookingFindOne;
    Patient.findOne = originalPatientFindOne;
  });

  void test('checkPriorEncounter returns true if active or finalised encounter exists', async () => {
    // Mock Encounter.findOne
    Encounter.findOne = async (query: any) => {
      assert.equal(query.doctorId, 'NPR-mock');
      assert.equal(query.patientToken, 'PT-mock');
      assert.deepEqual(query.status.$in, ['in_progress', 'finalised']);
      return { _id: 'mock-encounter-id' } as any;
    };

    const hasAccess = await encounterService.checkPriorEncounter('NPR-mock', 'PT-mock');
    assert.equal(hasAccess, true);
  });

  void test('checkPriorEncounter returns false if no encounter exists', async () => {
    Encounter.findOne = async () => {
      return null;
    };

    const hasAccess = await encounterService.checkPriorEncounter('NPR-mock', 'PT-mock');
    assert.equal(hasAccess, false);
  });

  void test('getPatientProfile returns full profile when doctor has prior encounter', async () => {
    Encounter.findOne = async () => {
      return { _id: 'mock-encounter' } as any; // Prior encounter exists
    };

    Patient.findOne = async (query: any) => {
      assert.equal(query.patientToken, 'PT-mock');
      return {
        patientToken: 'PT-mock',
        sex: 'male',
        county: 'Nairobi'
      } as any;
    };

    const profile = await encounterService.getPatientProfile('NPR-mock', 'PT-mock');
    assert.equal(profile.restricted, undefined);
    assert.equal(profile.patientToken, 'PT-mock');
    assert.equal(profile.sex, 'male');
  });

  void test('getPatientProfile throws Access Denied error when no prior encounter and no bookingRef', async () => {
    Encounter.findOne = async () => {
      return null; // No prior encounter
    };

    await assert.rejects(
      async () => {
        await encounterService.getPatientProfile('NPR-mock', 'PT-mock');
      },
      /Access Denied/
    );
  });

  void test('getPatientProfile returns restricted profile when prior encounter fails but bookingRef is provided', async () => {
    Encounter.findOne = async () => {
      return null; // No prior encounter
    };

    Booking.findOne = async (query: any) => {
      assert.equal(query.bookingRef, 'BK-mock');
      assert.equal(query.doctorId, 'NPR-mock');
      return {
        chiefComplaint: 'Persistent shivering and severe fever',
        patientNotes: 'Feels cold',
        submittedVitals: { temperatureCelsius: 38.9 }
      } as any;
    };

    const profile = await encounterService.getPatientProfile('NPR-mock', 'PT-mock', 'BK-mock');
    assert.equal(profile.restricted, true);
    assert.equal(profile.patientToken, 'PT-mock');
    assert.equal(profile.chiefComplaint, 'Persistent shivering and severe fever');
    assert.equal(profile.patientNotes, 'Feels cold');
    assert.equal(profile.submittedVitals.temperatureCelsius, 38.9);
  });

  void test('getTodayQueue fetches encounters created today', async () => {
    Encounter.find = () => {
      return {
        sort: () => [
          { encounterId: 'ENC-1', doctorId: 'NPR-mock' },
          { encounterId: 'ENC-2', doctorId: 'NPR-mock' }
        ]
      } as any;
    };

    const queue = await encounterService.getTodayQueue('NPR-mock');
    assert.equal(queue.length, 2);
    assert.equal(queue[0].encounterId, 'ENC-1');
  });

  void test('openEncounter transitions state to in_progress', async () => {
    let saved = false;
    const mockEncounter = {
      encounterId: 'ENC-mock',
      doctorId: 'NPR-mock',
      status: 'awaiting',
      startedAt: undefined as Date | undefined,
      save: async () => {
        saved = true;
      }
    };

    Encounter.findOne = async () => {
      return mockEncounter as any;
    };

    const result = await encounterService.openEncounter('ENC-mock', 'NPR-mock');
    assert.equal(result.status, 'in_progress');
    assert.ok(result.startedAt instanceof Date);
    assert.equal(saved, true);
  });

  void test('modifyEncounter backs up original SOAP note if edited for the first time', async () => {
    let saved = false;
    const mockEncounter = {
      encounterId: 'ENC-mock',
      doctorId: 'NPR-mock',
      status: 'in_progress',
      soapNote: {
        subjective: 'Initial subjective note',
        objective: 'Initial objective note',
        assessment: 'Initial assessment',
        plan: 'Initial plan',
        editedByDoctor: false
      },
      auditSummary: null as any,
      safetyStatus: 'STABLE',
      hasOverride: false,
      save: async () => {
        saved = true;
      }
    };

    Encounter.findOne = async () => {
      return mockEncounter as any;
    };

    const result = await encounterService.modifyEncounter('ENC-mock', 'NPR-mock', {
      subjective: 'Modified subjective note',
      objective: 'Modified objective note',
      assessment: 'Modified assessment',
      plan: 'Modified plan',
      safetyStatus: 'MONITOR',
      hasOverride: true
    });

    assert.equal(result.soapNote.editedByDoctor, true);
    assert.equal(result.soapNote.subjective, 'Modified subjective note');
    assert.equal(result.soapNote.originalNote?.subjective, 'Initial subjective note');
    assert.equal(result.safetyStatus, 'MONITOR');
    assert.equal(result.hasOverride, true);
    assert.equal(saved, true);
  });
});
