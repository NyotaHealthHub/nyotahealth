import { Router, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import {
  Doctor,
  DoctorAnalytics,
  DoctorEarnings,
  Patient,
  Booking,
  Encounter,
  OverrideEvent,
  GeospatialAlert
} from '../models/doctor/index.js';
import {
  bookingService,
  encounterService,
  overrideService,
  analyticsService,
  earningsService
} from '../services/doctor/index.js';

export const doctorApiRouter = Router();

// Typings assertions to bypass Mongoose v9 NodeNext union discrepancies
const DoctorModel = Doctor as any;
const AnalyticsModel = DoctorAnalytics as any;
const EarningsModel = DoctorEarnings as any;
const PatientModel = Patient as any;
const BookingModel = Booking as any;
const EncounterModel = Encounter as any;
const OverrideModel = OverrideEvent as any;
const AlertModel = GeospatialAlert as any;
const UserModel = User as any;

// Doctor Dashboard Memory Fallback Store
export const doctorMemoryStore = {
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
    verifiedAt: new Date('2025-01-10'),
    isOnline: true,
    lastSeenAt: new Date()
  },
  bookings: [
    {
      _id: 'bk-1',
      bookingRef: 'BK-20260528-001',
      patientToken: 'PT-20260515-088',
      doctorId: 'NPR-20261',
      requestedAt: new Date('2026-05-28T09:00:00Z'),
      scheduledFor: new Date('2026-05-28T10:00:00Z'),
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
  ] as any[],
  encounters: [
    {
      _id: 'enc-1',
      encounterId: 'ENC-20260528-876',
      bookingRef: 'BK-20260528-002',
      patientToken: 'PT-20260520-112',
      doctorId: 'NPR-20261',
      startedAt: undefined as any,
      finalisedAt: undefined as any,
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
  ] as any[],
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
  earnings: {
    entries: [
      {
        _id: 'bill-1',
        encounterId: 'ENC-20260525-442',
        patientToken: 'PT-20260510-332',
        serviceDate: new Date('2026-05-25T14:30:00Z'),
        amountDue: 10000,
        currency: 'KES',
        paymentStatus: 'paid',
        paidAt: new Date('2026-05-26T09:00:00Z')
      },
      {
        _id: 'bill-2',
        encounterId: 'ENC-20260524-119',
        patientToken: 'PT-20260512-876',
        serviceDate: new Date('2026-05-24T11:00:00Z'),
        amountDue: 10000,
        currency: 'KES',
        paymentStatus: 'paid',
        paidAt: new Date('2026-05-25T09:00:00Z')
      },
      {
        _id: 'bill-3',
        encounterId: 'ENC-20260528-111',
        patientToken: 'PT-20260515-088',
        serviceDate: new Date('2026-05-28T10:15:00Z'),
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
  overrides: [
    {
      _id: 'ov-1',
      encounterId: 'ENC-20260520-302',
      doctorId: 'NPR-20261',
      timestamp: new Date('2026-05-20T11:45:00Z'),
      aiRecommendation: 'Symptomatic supportive therapy only. Do not prescribe antibiotics for acute viral rhinitis.',
      kstgReference: 'KSTG-2025 Sec 4.1 Page 112',
      doctorDecision: 'Prescribed Amoxicillin 500mg 3x daily for 5 days.',
      rationale: 'Patient presents with thick purulent rhinorrhea, tender facial sinuses, and mild fever, indicative of secondary acute bacterial sinusitis complication.',
      safetyStatusAtOverride: 'MONITOR'
    }
  ],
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
      issuedAt: new Date('2026-05-27T08:00:00Z'),
      expiresAt: new Date('2026-06-10T17:00:00Z')
    }
  ],
  patients: [
    {
      _id: 'pat-amina-1',
      email: 'patient@nyotahealth.com',
      patientToken: 'PT-20260515-088',
      dateOfBirth: new Date('1995-10-15'),
      sex: 'male',
      county: 'Nairobi',
      subCounty: 'Ngong'
    }
  ] as any[]
};

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

// Fetch or create a patient dynamically
async function getPatientContext(req: Request): Promise<any> {
  const authHeader = req.headers.authorization;
  const userEmail = req.headers['x-user-email'] as string || 'patient@nyotahealth.com';
  const email = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : userEmail;

  if (isMongoConnected()) {
    let user = await UserModel.findOne({ email });
    if (!user) {
      user = await UserModel.create({
        email,
        passwordHash: 'seeded-mock-hash',
        role: 'patient',
        isActive: true
      });
    }

    let patient = await PatientModel.findOne({ userId: user._id });
    if (!patient) {
      patient = await PatientModel.create({
        userId: user._id,
        firstName: email.split('@')[0]?.toUpperCase() || 'EUGENE',
        lastName: 'MUTAI',
        dateOfBirth: new Date('1995-10-15'),
        gender: 'male',
        bloodType: 'B+',
        phone: '+254712345678',
        facilities: []
      });
    }
    return patient;
  } else {
    let patient = doctorMemoryStore.patients.find((p) => p.email === email);
    if (!patient) {
      patient = {
        _id: `pat-${Date.now()}`,
        email,
        patientToken: 'PT-20260515-088',
        dateOfBirth: new Date('1995-10-15'),
        sex: 'male',
        county: 'Nairobi',
        subCounty: 'Ngong'
      };
      doctorMemoryStore.patients.push(patient);
    }
    return patient;
  }
}

async function seedLiveDoctorDemo(persistentId: string): Promise<void> {
  if (!isMongoConnected()) return;
  try {
    const bookingCount = await BookingModel.countDocuments({ doctorId: persistentId });
    if (bookingCount === 0) {
      // Seed Patient
      let patientObj = await PatientModel.findOne({ patientToken: 'PT-20260515-088' });
      if (!patientObj) {
        await PatientModel.create({
          patientToken: 'PT-20260515-088',
          dateOfBirth: new Date('1995-10-15'),
          sex: 'male',
          county: 'Nairobi',
          subCounty: 'Ngong'
        });
      }

      // Seed Pending Booking
      await BookingModel.create({
        bookingRef: 'BK-20260528-001',
        patientToken: 'PT-20260515-088',
        doctorId: persistentId,
        requestedAt: new Date('2026-05-28T09:00:00Z'),
        scheduledFor: new Date('2026-05-28T10:00:00Z'),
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
        status: 'pending'
      });

      // Seed Accepted/Awaiting Encounter & Booking
      await BookingModel.create({
        bookingRef: 'BK-20260528-002',
        patientToken: 'PT-20260520-112',
        doctorId: persistentId,
        requestedAt: new Date('2026-05-28T10:00:00Z'),
        scheduledFor: new Date('2026-05-28T14:30:00Z'),
        chiefComplaint: 'Severe cough, chest tightness on breathing, and short of breath.',
        urgencyLevel: 'urgent',
        submittedVitals: {
          temperatureCelsius: 37.8,
          bloodPressureSystolic: 115,
          bloodPressureDiastolic: 75,
          pulseRate: 88,
          weightKg: 72
        },
        patientNotes: 'Feels tight in chest.',
        status: 'accepted'
      });

      await EncounterModel.create({
        encounterId: 'ENC-20260528-876',
        bookingRef: 'BK-20260528-002',
        patientToken: 'PT-20260520-112',
        doctorId: persistentId,
        status: 'awaiting',
        submittedVitals: {
          temperatureCelsius: 37.8,
          bloodPressureSystolic: 115,
          bloodPressureDiastolic: 75,
          pulseRate: 88,
          weightKg: 72
        },
        chiefComplaint: 'Severe cough, chest tightness on breathing, and short of breath.',
        hasOverride: false,
        createdAt: new Date() // Force current date so it shows up in Today's Encounter Queue
      });

      // Seed GeospatialAlert
      const alertExists = await AlertModel.findOne({ alertId: 'AL-KisumuKisii-Kisumu' });
      if (!alertExists) {
        await AlertModel.create({
          alertId: 'AL-KisumuKisii-Kisumu',
          condition: 'Malaria Outbreak Alert',
          county: 'Nairobi',
          subCounty: 'Ngong',
          caseTrend: 'spike',
          caseCount: 142,
          isActive: true,
          issuedAt: new Date('2026-05-27T08:00:00Z'),
          expiresAt: new Date('2026-06-10T17:00:00Z')
        });
      }

      // Seed Earnings & Analytics
      const earningsExists = await EarningsModel.findOne({ doctorId: persistentId });
      if (!earningsExists) {
        await EarningsModel.create({
          doctorId: persistentId,
          entries: [
            {
              _id: new mongoose.Types.ObjectId(),
              encounterId: 'ENC-20260525-442',
              patientToken: 'PT-20260510-332',
              serviceDate: new Date('2026-05-25T14:30:00Z'),
              amountDue: 10000,
              currency: 'KES',
              paymentStatus: 'paid',
              paidAt: new Date('2026-05-26T09:00:00Z')
            },
            {
              _id: new mongoose.Types.ObjectId(),
              encounterId: 'ENC-20260524-119',
              patientToken: 'PT-20260512-876',
              serviceDate: new Date('2026-05-24T11:00:00Z'),
              amountDue: 10000,
              currency: 'KES',
              paymentStatus: 'paid',
              paidAt: new Date('2026-05-25T09:00:00Z')
            }
          ],
          summary: {
            totalEarnedThisMonth: 120000,
            totalPending: 10000,
            totalEarnedAllTime: 1200000
          }
        });
      }

      const analyticsExists = await AnalyticsModel.findOne({ doctorId: persistentId });
      if (!analyticsExists) {
        await AnalyticsModel.create({
          doctorId: persistentId,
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
        });
      }
    }
  } catch (err) {
    console.error('Failed to seed live doctor demo:', err);
  }
}

// 1. GET /api/doctor/profile
doctorApiRouter.get('/doctor/profile', async (req: Request, res: Response) => {
  try {
    const persistentId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      await seedLiveDoctorDemo(persistentId);
      let doctor = await DoctorModel.findOne({ persistentId });
      if (!doctor) {
        doctor = await DoctorModel.create({
          persistentId,
          fullName: 'Dr. Amina Patel',
          licenceNumber: 'KMPDC-A123',
          specialisation: 'Internal Medicine',
          facility: 'Nyota Health Nairobi Clinic',
          county: 'Nairobi',
          subCounty: 'Ngong',
          verificationStatus: 'verified',
          verifiedAt: new Date(),
          isOnline: true
        });
      }
      res.json({ success: true, profile: doctor });
    } else {
      res.json({ success: true, profile: doctorMemoryStore.profile });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 2. GET /api/doctor/bookings (Pending requests)
doctorApiRouter.get('/doctor/bookings', async (req: Request, res: Response) => {
  try {
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      await seedLiveDoctorDemo(doctorId);
      const bookings = await bookingService.getPendingRequests(doctorId);
      res.json({ success: true, bookings });
    } else {
      res.json({ success: true, bookings: doctorMemoryStore.bookings });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 3. POST /api/doctor/bookings/:id/accept
doctorApiRouter.post('/doctor/bookings/:id/accept', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const result = await bookingService.acceptRequest(id, doctorId);
      res.json({ success: true, ...result });
    } else {
      const booking = doctorMemoryStore.bookings.find((b) => b._id === id) as any;
      if (!booking) {
        res.status(404).json({ error: 'Booking request not found.' });
        return;
      }

      booking.status = 'accepted';
      const encounterId = `ENC-20260528-${Math.floor(10000 + Math.random() * 90000)}`;
      const encounter = {
        _id: `enc-${Date.now()}`,
        encounterId,
        bookingRef: booking.bookingRef,
        patientToken: booking.patientToken,
        doctorId,
        status: 'awaiting',
        startedAt: new Date(),
        finalisedAt: new Date(),
        submittedVitals: booking.submittedVitals,
        chiefComplaint: booking.chiefComplaint,
        hasOverride: false
      } as any;

      doctorMemoryStore.bookings = doctorMemoryStore.bookings.filter((b) => b._id !== id);
      doctorMemoryStore.encounters.push(encounter);

      res.json({ success: true, booking, encounter });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 4. POST /api/doctor/bookings/:id/decline
doctorApiRouter.post('/doctor/bookings/:id/decline', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const { reason } = req.body;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const booking = await bookingService.declineRequest(id, doctorId, reason);
      res.json({ success: true, booking });
    } else {
      const booking = doctorMemoryStore.bookings.find((b) => b._id === id) as any;
      if (!booking) {
        res.status(404).json({ error: 'Booking request not found.' });
        return;
      }

      booking.status = 'declined';
      booking.declineReason = reason || 'Scheduling conflict';
      doctorMemoryStore.bookings = doctorMemoryStore.bookings.filter((b) => b._id !== id);

      res.json({ success: true, booking });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 5. GET /api/doctor/encounters (Today Queue)
doctorApiRouter.get('/doctor/encounters', async (req: Request, res: Response) => {
  try {
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const encounters = await encounterService.getTodayQueue(doctorId);
      res.json({ success: true, encounters });
    } else {
      res.json({ success: true, encounters: doctorMemoryStore.encounters });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 6. POST /api/doctor/encounters/:id/open
doctorApiRouter.post('/doctor/encounters/:id/open', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const encounter = await encounterService.openEncounter(id, doctorId);
      res.json({ success: true, encounter });
    } else {
      const encounter = doctorMemoryStore.encounters.find((e) => e.encounterId === id) as any;
      if (!encounter) {
        res.status(404).json({ error: 'Encounter not found.' });
        return;
      }

      if (encounter.status === 'awaiting') {
        encounter.status = 'in_progress';
        encounter.startedAt = new Date();
      }

      res.json({ success: true, encounter });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 7. POST /api/doctor/encounters/:id/modify
doctorApiRouter.post('/doctor/encounters/:id/modify', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const { subjective, objective, assessment, plan, auditSummary, safetyStatus, hasOverride } = req.body;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const encounter = await encounterService.modifyEncounter(id, doctorId, {
        subjective,
        objective,
        assessment,
        plan,
        auditSummary,
        safetyStatus,
        hasOverride
      });
      res.json({ success: true, encounter });
    } else {
      const encounter = doctorMemoryStore.encounters.find((e) => e.encounterId === id) as any;
      if (!encounter) {
        res.status(404).json({ error: 'Encounter not found.' });
        return;
      }

      encounter.soapNote = {
        subjective,
        objective,
        assessment,
        plan,
        editedByDoctor: true,
        originalNote: encounter.soapNote?.originalNote || { subjective, objective, assessment, plan }
      };

      if (auditSummary) encounter.auditSummary = auditSummary;
      if (safetyStatus) encounter.safetyStatus = safetyStatus;
      if (hasOverride !== undefined) encounter.hasOverride = hasOverride;

      res.json({ success: true, encounter });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 8. POST /api/doctor/encounters/:id/finalise
doctorApiRouter.post('/doctor/encounters/:id/finalise', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const result = await encounterService.finaliseEncounter(id, doctorId);
      res.json({ success: true, ...result });
    } else {
      const encounter = doctorMemoryStore.encounters.find((e) => e.encounterId === id) as any;
      if (!encounter) {
        res.status(404).json({ error: 'Encounter not found.' });
        return;
      }

      encounter.status = 'finalised';
      encounter.finalisedAt = new Date();

      const billing = {
        _id: `bill-${Date.now()}`,
        encounterId: encounter.encounterId,
        patientToken: encounter.patientToken,
        serviceDate: new Date(),
        amountDue: 10000,
        currency: 'KES',
        paymentStatus: 'pending'
      };

      doctorMemoryStore.earnings.entries.push(billing);
      doctorMemoryStore.earnings.summary.totalPending += 10000;

      res.json({ success: true, encounter, earningsEntry: billing });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 9. POST /api/doctor/encounters/:id/cancel
doctorApiRouter.post('/doctor/encounters/:id/cancel', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const { reason } = req.body;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const encounter = await encounterService.cancelEncounter(id, doctorId, reason);
      res.json({ success: true, encounter });
    } else {
      const encounter = doctorMemoryStore.encounters.find((e) => e.encounterId === id) as any;
      if (!encounter) {
        res.status(404).json({ error: 'Encounter not found.' });
        return;
      }

      encounter.status = 'cancelled';
      res.json({ success: true, encounter });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 10. GET /api/doctor/patient-profile/:token (Absolute Boundaries Enforced!)
doctorApiRouter.get('/doctor/patient-profile/:token', async (req: Request, res: Response) => {
  try {
    const token = req.params['token'] as string;
    const { bookingRef } = req.query;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const profile = await encounterService.getPatientProfile(doctorId, token, bookingRef as string);
      res.json({ success: true, profile });
    } else {
      const hasPriorEncounter = doctorMemoryStore.encounters.some(
        (e) => e.doctorId === doctorId && e.patientToken === token && ['in_progress', 'finalised'].includes(e.status)
      );

      if (!hasPriorEncounter) {
        if (bookingRef) {
          const booking = doctorMemoryStore.bookings.find((b) => b.bookingRef === bookingRef && b.doctorId === doctorId);
          if (booking) {
            res.json({
              success: true,
              profile: {
                patientToken: token,
                restricted: true,
                chiefComplaint: booking.chiefComplaint,
                submittedVitals: booking.submittedVitals,
                patientNotes: booking.patientNotes
              }
            });
            return;
          }
        }
        res.status(403).json({ error: 'Access Denied: Prior encounter check failed.' });
        return;
      }

      const patient = doctorMemoryStore.patients.find((p) => p.patientToken === token) || {
        patientToken: token,
        dateOfBirth: new Date('1995-10-15'),
        sex: 'male',
        county: 'Nairobi',
        subCounty: 'Ngong'
      };

      res.json({ success: true, profile: patient });
    }
  } catch (err) {
    res.status(403).json({ error: err instanceof Error ? err.message : 'Access Denied.' });
  }
});

// 11. POST /api/doctor/encounters/:id/override
doctorApiRouter.post('/doctor/encounters/:id/override', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const { aiRecommendation, kstgReference, doctorDecision, rationale, safetyStatusAtOverride } = req.body;
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const event = await overrideService.logOverride({
        encounterId: id,
        doctorId,
        aiRecommendation,
        kstgReference,
        doctorDecision,
        rationale,
        safetyStatusAtOverride
      });
      res.json({ success: true, event });
    } else {
      const event = {
        _id: `ov-${Date.now()}`,
        encounterId: id,
        doctorId,
        timestamp: new Date(),
        aiRecommendation,
        kstgReference,
        doctorDecision,
        rationale,
        safetyStatusAtOverride
      } as any;

      doctorMemoryStore.overrides.push(event);

      const encounter = doctorMemoryStore.encounters.find((e) => e.encounterId === id) as any;
      if (encounter) {
        encounter.hasOverride = true;
      }

      res.json({ success: true, event });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 12. GET /api/doctor/analytics
doctorApiRouter.get('/doctor/analytics', async (req: Request, res: Response) => {
  try {
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const analytics = await analyticsService.getPerformanceMetrics(doctorId);
      res.json({ success: true, analytics });
    } else {
      res.json({ success: true, analytics: doctorMemoryStore.analytics });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 13. GET /api/doctor/earnings
doctorApiRouter.get('/doctor/earnings', async (req: Request, res: Response) => {
  try {
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const billing = await earningsService.getDoctorBilling(doctorId);
      res.json({ success: true, billing });
    } else {
      res.json({ success: true, billing: doctorMemoryStore.earnings });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 14. GET /api/doctor/alerts
doctorApiRouter.get('/doctor/alerts', async (req: Request, res: Response) => {
  try {
    const doctorId = (req.headers['x-doctor-id'] as string) || 'NPR-20261';

    if (isMongoConnected()) {
      const doctor = await DoctorModel.findOne({ persistentId: doctorId });
      const county = doctor?.county || 'Nairobi';
      const subCounty = doctor?.subCounty || 'Ngong';

      const alerts = await AlertModel.find({ county, subCounty, isActive: true });
      res.json({ success: true, alerts });
    } else {
      res.json({ success: true, alerts: doctorMemoryStore.alerts });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});
