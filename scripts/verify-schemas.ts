import mongoose from 'mongoose';
import { Doctor } from '../src/models/doctor/Doctor.js';
import { DoctorAnalytics } from '../src/models/doctor/DoctorAnalytics.js';
import { DoctorEarnings } from '../src/models/doctor/DoctorEarnings.js';
import { Patient } from '../src/models/doctor/Patient.js';
import { Booking } from '../src/models/doctor/Booking.js';
import { Encounter } from '../src/models/doctor/Encounter.js';
import { OverrideEvent } from '../src/models/doctor/OverrideEvent.js';
import { GeospatialAlert } from '../src/models/doctor/GeospatialAlert.js';

async function runSchemaVerification() {
  console.log('=== NYOTA HEALTH: MONGOOSE SCHEMAS VERIFICATION ===\n');

  let failed = false;

  const assert = (condition: boolean, msg: string) => {
    if (condition) {
      console.log(`[PASS] ${msg}`);
    } else {
      console.error(`[FAIL] ${msg}`);
      failed = true;
    }
  };

  try {
    // 1. Verify Doctor Model
    console.log('1. Verifying Doctor Schema...');
    const docWithMissingFields = new Doctor({});
    try {
      await docWithMissingFields.validate();
      assert(false, 'Doctor should fail validation when empty');
    } catch (err: any) {
      assert(err.errors.persistentId, 'Doctor catches missing persistentId');
      assert(err.errors.fullName, 'Doctor catches missing fullName');
      assert(err.errors.licenceNumber, 'Doctor catches missing licenceNumber');
    }

    const validDoc = new Doctor({
      persistentId: 'NPR-88121',
      fullName: 'Dr. Amina Patel',
      licenceNumber: 'KMPDC-A123',
      specialisation: 'Internal Medicine',
      facility: 'Nairobi Clinic',
      county: 'Nairobi',
      subCounty: 'Ngong',
      verificationStatus: 'verified'
    });
    await validDoc.validate();
    assert(true, 'Compliant Doctor passes validation successfully');
    
    // Test Virtuals
    assert(validDoc.fullName === 'Dr. Amina Patel', 'Doctor fullName virtual resolved correctly');

    // 2. Verify Patient Model & Pre-Save Hooks
    console.log('\n2. Verifying Patient Schema & Lifecycle Hooks...');
    const validPatient = new Patient({
      patientToken: 'PT-20260528-991',
      dateOfBirth: new Date('1995-10-15'),
      sex: 'male',
      county: 'Nairobi',
      subCounty: 'Ngong'
    });
    
    await validPatient.validate();
    assert(true, 'Compliant Patient passes validation successfully');
    assert(validPatient.age === 30, `Patient age virtual resolved correctly (Value: ${validPatient.age})`);

    // Test patientToken Auto-Generation Hook
    const patientWithNoId = new Patient({
      dateOfBirth: new Date('1998-05-20'),
      sex: 'female'
    });
    // Triggers validation lifecycle (which runs pre-validate hook)
    await patientWithNoId.validate();
    assert(patientWithNoId.patientToken.startsWith('PT-'), `Patient pre-validate hook auto-generated unique Token: ${patientWithNoId.patientToken}`);

    // 3. Verify Booking Model
    console.log('\n3. Verifying Booking Schema...');
    const validBooking = new Booking({
      bookingRef: 'BK-20260528-55412',
      patientToken: 'PT-20260515-088',
      doctorId: 'NPR-20261',
      requestedAt: new Date(),
      scheduledFor: new Date(),
      chiefComplaint: 'Severe shivering and fever',
      urgencyLevel: 'urgent',
      submittedVitals: {
        temperatureCelsius: 38.9,
        bloodPressureSystolic: 122,
        bloodPressureDiastolic: 81
      }
    });
    await validBooking.validate();
    assert(true, 'Compliant Booking passes validation successfully');

    // 4. Verify Encounter Model
    console.log('\n4. Verifying Encounter Schema...');
    const validEncounter = new Encounter({
      encounterId: 'ENC-20260528-99881',
      bookingRef: 'BK-20260528-55412',
      patientToken: 'PT-20260515-088',
      doctorId: 'NPR-20261',
      status: 'awaiting',
      hasOverride: false
    });
    await validEncounter.validate();
    assert(true, 'Compliant Encounter passes validation successfully');

    // 5. Verify OverrideEvent Model
    console.log('\n5. Verifying OverrideEvent Schema...');
    const validOverride = new OverrideEvent({
      encounterId: 'ENC-20260528-99881',
      doctorId: 'NPR-20261',
      timestamp: new Date(),
      aiRecommendation: 'Supportive care only',
      kstgReference: 'KSTG-2025 Sec 4',
      doctorDecision: 'Prescribed antibiotics',
      rationale: 'Secondary bacterial sinusitis signs present',
      safetyStatusAtOverride: 'MONITOR'
    });
    await validOverride.validate();
    assert(true, 'Compliant OverrideEvent passes validation successfully');

    // 6. Verify DoctorAnalytics Model
    console.log('\n6. Verifying DoctorAnalytics Schema...');
    const validAnalytics = new DoctorAnalytics({
      doctorId: 'NPR-20261',
      period: 'monthly',
      periodStart: new Date(),
      totalEncounters: 10,
      kstgAdherenceRate: 0.9
    });
    await validAnalytics.validate();
    assert(true, 'Compliant DoctorAnalytics passes validation successfully');

    // 7. Verify DoctorEarnings Model
    console.log('\n7. Verifying DoctorEarnings Schema...');
    const validEarnings = new DoctorEarnings({
      doctorId: 'NPR-20261',
      encounterId: 'ENC-20260528-99881',
      patientToken: 'PT-20260515-088',
      serviceDate: new Date(),
      amountDue: 10000,
      paymentStatus: 'pending'
    });
    await validEarnings.validate();
    assert(true, 'Compliant DoctorEarnings passes validation successfully');

    // 8. Verify GeospatialAlert Model
    console.log('\n8. Verifying GeospatialAlert Schema...');
    const validAlert = new GeospatialAlert({
      alertId: 'AL-NGONG-MALARIA',
      condition: 'Malaria Outbreak',
      county: 'Nairobi',
      subCounty: 'Ngong',
      caseTrend: 'spike',
      caseCount: 148,
      issuedAt: new Date(),
      expiresAt: new Date()
    });
    await validAlert.validate();
    assert(true, 'Compliant GeospatialAlert passes validation successfully');

    console.log('\n====================================================');
    if (!failed) {
      console.log('🎉 SCHEMA VERIFICATION SUCCESS: All Mongoose MongoDB Schemas work correctly!');
    } else {
      console.error('❌ SCHEMA VERIFICATION FAILED: Fix schema compilation issues.');
    }
  } catch (err) {
    console.error('Fatal schema verification error:', err);
  }
}

void runSchemaVerification();
