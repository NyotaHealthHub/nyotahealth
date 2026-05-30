import { Router, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import {
  User,
  Facility,
  Doctor,
  DoctorAvailability,
  Patient,
  Appointment,
  Consultation
} from '../models/index.js';
import {
  Booking as DocBooking,
  Doctor as DocDashboardDoctor
} from '../models/doctor/index.js';
import { doctorMemoryStore } from './doctorApi.js';

// Explicit type-assertion to any to bypass complex Mongoose v9.x union types in NodeNext resolution
const UserModel = User as any;
const FacilityModel = Facility as any;
const DoctorModel = Doctor as any;
const DoctorAvailabilityModel = DoctorAvailability as any;
const PatientModel = Patient as any;
const AppointmentModel = Appointment as any;
const ConsultationModel = Consultation as any;
const DocBookingModel = DocBooking as any;
const DocDashboardDoctorModel = DocDashboardDoctor as any;

export const apiRouter = Router();

// In-Memory Fallback Store if MongoDB is not connected
const memoryStore = {
  facilities: [
    {
      _id: 'fac-1',
      name: 'Nyota Health Nairobi Clinic',
      type: 'clinic',
      address: { street: '12 Ngong Road', city: 'Nairobi', county: 'Nairobi County', country: 'Kenya' },
      phone: '+254711000000',
      email: 'nairobi@nyotahealth.com',
      isActive: true
    },
    {
      _id: 'fac-2',
      name: 'Nyota Health Mombasa Hospital',
      type: 'hospital',
      address: { street: '45 Nyerere Avenue', city: 'Mombasa', county: 'Mombasa County', country: 'Kenya' },
      phone: '+254722000000',
      email: 'mombasa@nyotahealth.com',
      isActive: true
    }
  ],
  doctors: [
    {
      _id: 'doc-1',
      firstName: 'Amina',
      lastName: 'Patel',
      title: 'Dr.',
      specialisation: 'Internal Medicine',
      licenseNumber: 'KMPDC-A123',
      facilities: ['fac-1'],
      persistentPractitionerId: 'persistent-doc-amina',
      fullName: 'Dr. Amina Patel',
      isActive: true
    },
    {
      _id: 'doc-2',
      firstName: 'Samuel',
      lastName: 'Mensah',
      title: 'Dr.',
      specialisation: 'Cardiology',
      licenseNumber: 'KMPDC-S456',
      facilities: ['fac-1'],
      persistentPractitionerId: 'persistent-doc-samuel',
      fullName: 'Dr. Samuel Mensah',
      isActive: true
    },
    {
      _id: 'doc-3',
      firstName: 'Lila',
      lastName: 'Okoye',
      title: 'Dr.',
      specialisation: 'Pediatrics',
      licenseNumber: 'KMPDC-L789',
      facilities: ['fac-2'],
      persistentPractitionerId: 'persistent-doc-lila',
      fullName: 'Dr. Lila Okoye',
      isActive: true
    },
    {
      _id: 'doc-4',
      firstName: 'Karim',
      lastName: 'Yusuf',
      title: 'Dr.',
      specialisation: 'Family Medicine',
      licenseNumber: 'KMPDC-K012',
      facilities: ['fac-1', 'fac-2'],
      persistentPractitionerId: 'persistent-doc-karim',
      fullName: 'Dr. Karim Yusuf',
      isActive: true
    }
  ],
  doctorAvailabilities: [
    {
      doctorId: 'doc-1',
      facilityId: 'fac-1',
      slotDurationMins: 30,
      weeklySchedule: [
        { day: 'monday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'tuesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'wednesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'thursday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'friday', isWorking: true, startTime: '08:00', endTime: '17:00' }
      ]
    },
    {
      doctorId: 'doc-2',
      facilityId: 'fac-1',
      slotDurationMins: 30,
      weeklySchedule: [
        { day: 'monday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'tuesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'wednesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'thursday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'friday', isWorking: true, startTime: '08:00', endTime: '17:00' }
      ]
    },
    {
      doctorId: 'doc-3',
      facilityId: 'fac-2',
      slotDurationMins: 30,
      weeklySchedule: [
        { day: 'monday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'tuesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'wednesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'thursday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'friday', isWorking: true, startTime: '08:00', endTime: '17:00' }
      ]
    },
    {
      doctorId: 'doc-4',
      facilityId: 'fac-1',
      slotDurationMins: 30,
      weeklySchedule: [
        { day: 'monday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'tuesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'wednesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'thursday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'friday', isWorking: true, startTime: '08:00', endTime: '17:00' }
      ]
    },
    {
      doctorId: 'doc-4',
      facilityId: 'fac-2',
      slotDurationMins: 30,
      weeklySchedule: [
        { day: 'monday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'tuesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'wednesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'thursday', isWorking: true, startTime: '08:00', endTime: '17:00' },
        { day: 'friday', isWorking: true, startTime: '08:00', endTime: '17:00' }
      ]
    }
  ],
  patients: [] as any[],
  appointments: [] as any[],
  consultations: [] as any[]
};

// Returns if MongoDB connection is active
function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

// Fetch or create a patient (and their medical records) dynamically
async function getPatientContext(req: Request): Promise<any> {
  const authHeader = req.headers.authorization;
  const userEmail = req.headers['x-user-email'] as string || 'patient@nyotahealth.com';
  const email = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : userEmail;

  if (isMongoConnected()) {
    // MongoDB flow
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
      // Find facility
      const facility = await FacilityModel.findOne() || { _id: new mongoose.Types.ObjectId() };
      patient = await PatientModel.create({
        userId: user._id,
        firstName: email.split('@')[0]?.toUpperCase() || 'EUGENE',
        lastName: 'MUTAI',
        dateOfBirth: new Date('1995-10-15'),
        gender: 'male',
        bloodType: 'B+',
        phone: '+254712345678',
        facilities: [facility._id]
      });

      // Seed past consultation for MongoDB user
      const doctor = await DoctorModel.findOne() || { _id: new mongoose.Types.ObjectId() };
      const appt = await AppointmentModel.create({
        patientId: patient._id,
        doctorId: doctor._id,
        facilityId: facility._id,
        appointmentType: 'general_consultation',
        scheduledAt: new Date(Date.now() - 10 * 24 * 3600 * 1000), // 10 days ago
        durationMins: 30,
        status: 'completed',
        bookedAt: new Date(Date.now() - 15 * 24 * 3600 * 1000)
      });

      await ConsultationModel.create({
        appointmentId: appt._id,
        patientId: patient._id,
        doctorId: doctor._id,
        facilityId: facility._id,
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
          weight: 70,
          height: 175,
          recordedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000)
        },
        medications: [
          {
            name: 'Azithromycin 500mg',
            frequency: '1x daily',
            durationDays: 5,
            startDate: new Date(Date.now() - 3 * 24 * 3600 * 1000), // started 3 days ago, 2 remaining
            notes: 'Take after meals.',
            isActive: true
          },
          {
            name: 'Salbutamol Inhaler',
            frequency: '2 puffs as needed',
            durationDays: 30,
            startDate: new Date(Date.now() - 10 * 24 * 3600 * 1000), // started 10 days ago, 20 remaining
            notes: 'For chest tightness.',
            isActive: true
          }
        ]
      });
    }

    return patient;
  } else {
    // Memory fallback flow
    let patient = memoryStore.patients.find((p) => p.email === email);
    if (!patient) {
      const randomId = Math.floor(10000 + Math.random() * 90000);
      patient = {
        _id: `pat-${Date.now()}`,
        email,
        firstName: email.split('@')[0]?.toUpperCase() || 'EUGENE',
        lastName: 'MUTAI',
        patientId: `NYT-${randomId}`,
        dateOfBirth: new Date('1995-10-15'),
        gender: 'male',
        bloodType: 'B+',
        phone: '+254712345678',
        facilities: ['fac-1'],
        emergencyContact: {
          name: 'Jane Mutai',
          relationship: 'Sister',
          phone: '+254722222222'
        },
        age: 30,
        fullName: `${email.split('@')[0]?.toUpperCase() || 'EUGENE'} MUTAI`
      };
      memoryStore.patients.push(patient);

      // Seed mock consultation & past appointment
      const mockApptId = `appt-past-${Date.now()}`;
      memoryStore.appointments.push({
        _id: mockApptId,
        patientId: patient._id,
        doctorId: 'doc-1',
        facilityId: 'fac-1',
        appointmentType: 'general_consultation',
        scheduledAt: new Date(Date.now() - 10 * 24 * 3600 * 1000),
        durationMins: 30,
        status: 'completed',
        bookedAt: new Date(Date.now() - 15 * 24 * 3600 * 1000)
      });

      memoryStore.consultations.push({
        _id: `con-${Date.now()}`,
        appointmentId: mockApptId,
        patientId: patient._id,
        doctorId: 'doc-1',
        facilityId: 'fac-1',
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
          weight: 70,
          height: 175,
          recordedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000)
        },
        medications: [
          {
            name: 'Azithromycin 500mg',
            frequency: '1x daily',
            durationDays: 5,
            startDate: new Date(Date.now() - 3 * 24 * 3600 * 1000), // started 3 days ago, 2 remaining
            notes: 'Take after meals.',
            isActive: true
          },
          {
            name: 'Salbutamol Inhaler',
            frequency: '2 puffs as needed',
            durationDays: 30,
            startDate: new Date(Date.now() - 10 * 24 * 3600 * 1000), // started 10 days ago, 20 remaining
            notes: 'For chest tightness.',
            isActive: true
          }
        ],
        createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000)
      });
    }

    return patient;
  }
}

// 1. GET /api/patient/me
apiRouter.get('/patient/me', async (req: Request, res: Response) => {
  try {
    const patient = await getPatientContext(req);
    res.json({ success: true, patient });
  } catch (err) {
    console.error('ERROR in /api/patient/me:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 2. GET /api/patient/consultations
apiRouter.get('/patient/consultations', async (req: Request, res: Response) => {
  try {
    const patient = await getPatientContext(req);

    if (isMongoConnected()) {
      const consultations = await ConsultationModel.find({ patientId: patient._id })
        .populate('doctorId')
        .populate('facilityId')
        .sort({ createdAt: -1 });
      res.json({ success: true, consultations });
    } else {
      const consultations = memoryStore.consultations
        .filter((c) => c.patientId === patient._id)
        .map((c) => {
          const doctor = memoryStore.doctors.find((d) => d._id === c.doctorId);
          const facility = memoryStore.facilities.find((f) => f._id === c.facilityId);
          return { ...c, doctorId: doctor, facilityId: facility };
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      res.json({ success: true, consultations });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 3. GET /api/patient/appointments
apiRouter.get('/patient/appointments', async (req: Request, res: Response) => {
  try {
    const patient = await getPatientContext(req);

    if (isMongoConnected()) {
      const appointments = await AppointmentModel.find({ patientId: patient._id })
        .populate('doctorId')
        .populate('facilityId')
        .sort({ scheduledAt: 1 });
      res.json({ success: true, appointments });
    } else {
      const appointments = memoryStore.appointments
        .filter((a) => a.patientId === patient._id)
        .map((a) => {
          const doctor = memoryStore.doctors.find((d) => d._id === a.doctorId);
          const facility = memoryStore.facilities.find((f) => f._id === a.facilityId);
          return { ...a, doctorId: doctor, facilityId: facility };
        })
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
      res.json({ success: true, appointments });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 4. POST /api/patient/appointments (Book New Appointment)
apiRouter.post('/patient/appointments', async (req: Request, res: Response) => {
  try {
    const patient = await getPatientContext(req);
    const { doctorId, facilityId, appointmentType, scheduledAt } = req.body;

    if (!doctorId || !facilityId || !appointmentType || !scheduledAt) {
      res.status(400).json({ error: 'Missing required booking parameters.' });
      return;
    }

    const scheduledDate = new Date(scheduledAt);

    if (isMongoConnected()) {
      // 1. Conflict checking / Double-booking guard
      const conflict = await AppointmentModel.findOne({
        doctorId,
        facilityId,
        scheduledAt: scheduledDate,
        status: { $in: ['pending', 'confirmed'] }
      });

      if (conflict) {
        res.status(409).json({ error: 'This slot is already booked. Please choose another time.' });
        return;
      }

      // 2. Fetch slot duration
      const availability = await DoctorAvailabilityModel.findOne({ doctorId, facilityId });
      const durationMins = availability?.slotDurationMins || 30;

      // 3. Generate Booking Reference and link collections
      const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomRef = Math.floor(10000 + Math.random() * 90000);
      const bookingRef = `BK-${todayStr}-${randomRef}`;

      // Find doctor's persistentId
      const docObj = await DoctorModel.findById(doctorId);
      const persistentDocId = docObj?.persistentId || 'NPR-20261';

      // Create Booking Request document
      await DocBookingModel.create({
        bookingRef,
        patientToken: patient.patientId || `PT-${todayStr}-${Math.floor(100 + Math.random() * 900)}`,
        doctorId: persistentDocId,
        requestedAt: new Date(),
        scheduledFor: scheduledDate,
        chiefComplaint: 'Routine Clinical Evaluation',
        urgencyLevel: 'routine',
        status: 'pending'
      });

      const newAppt = await AppointmentModel.create({
        patientId: patient._id,
        doctorId,
        facilityId,
        appointmentType,
        scheduledAt: scheduledDate,
        durationMins,
        status: 'pending',
        bookingRef,
        bookedAt: new Date()
      });

      res.json({ success: true, appointment: newAppt });
    } else {
      // Memory Store Conflict Guard
      const conflict = memoryStore.appointments.find(
        (a) =>
          a.doctorId === doctorId &&
          a.facilityId === facilityId &&
          new Date(a.scheduledAt).getTime() === scheduledDate.getTime() &&
          ['pending', 'confirmed'].includes(a.status)
      );

      if (conflict) {
        res.status(409).json({ error: 'This slot is already booked. Please choose another time.' });
        return;
      }

      const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomRef = Math.floor(10000 + Math.random() * 90000);
      const bookingRef = `BK-${todayStr}-${randomRef}`;

      // Synchronize in-memory doctor bookings list
      doctorMemoryStore.bookings.push({
        _id: `bk-${Date.now()}`,
        bookingRef,
        patientToken: patient.patientId || `PT-${todayStr}-${Math.floor(100 + Math.random() * 900)}`,
        doctorId: 'NPR-20261',
        requestedAt: new Date(),
        scheduledFor: scheduledDate,
        chiefComplaint: 'Routine Clinical Evaluation',
        urgencyLevel: 'routine',
        status: 'pending'
      });

      const durationMins = 30;
      const newAppt = {
        _id: `appt-${Date.now()}`,
        patientId: patient._id,
        doctorId,
        facilityId,
        appointmentType,
        scheduledAt: scheduledDate,
        durationMins,
        status: 'pending',
        bookingRef,
        bookedAt: new Date()
      };

      memoryStore.appointments.push(newAppt);
      res.json({ success: true, appointment: newAppt });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 5. POST /api/patient/appointments/:id/reschedule
apiRouter.post('/patient/appointments/:id/reschedule', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { newScheduledAt } = req.body;

    if (!newScheduledAt) {
      res.status(400).json({ error: 'Missing new scheduled date.' });
      return;
    }

    const newDate = new Date(newScheduledAt);

    if (isMongoConnected()) {
      const appt = await AppointmentModel.findById(id);
      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }

      // Conflict guard
      const conflict = await AppointmentModel.findOne({
        doctorId: appt.doctorId,
        facilityId: appt.facilityId,
        scheduledAt: newDate,
        _id: { $ne: appt._id },
        status: { $in: ['pending', 'confirmed'] }
      });

      if (conflict) {
        res.status(409).json({ error: 'The selected slot is already booked.' });
        return;
      }

      // Record in reschedule history
      const entry = {
        previousScheduledAt: appt.scheduledAt,
        newScheduledAt: newDate,
        rescheduledAt: new Date(),
        rescheduledBy: appt.patientId // Patient context
      };

      appt.rescheduleHistory = appt.rescheduleHistory || [];
      appt.rescheduleHistory.push(entry);
      appt.scheduledAt = newDate;
      appt.status = 'pending'; // Reset back to pending upon reschedule
      await appt.save();

      res.json({ success: true, appointment: appt });
    } else {
      const appt = memoryStore.appointments.find((a) => a._id === id);
      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }

      const conflict = memoryStore.appointments.find(
        (a) =>
          a.doctorId === appt.doctorId &&
          a.facilityId === appt.facilityId &&
          new Date(a.scheduledAt).getTime() === newDate.getTime() &&
          a._id !== appt._id &&
          ['pending', 'confirmed'].includes(a.status)
      );

      if (conflict) {
        res.status(409).json({ error: 'The selected slot is already booked.' });
        return;
      }

      appt.rescheduleHistory = appt.rescheduleHistory || [];
      appt.rescheduleHistory.push({
        previousScheduledAt: appt.scheduledAt,
        newScheduledAt: newDate,
        rescheduledAt: new Date(),
        rescheduledBy: appt.patientId
      });
      appt.scheduledAt = newDate;
      appt.status = 'pending';

      res.json({ success: true, appointment: appt });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 6. POST /api/patient/appointments/:id/cancel
apiRouter.post('/patient/appointments/:id/cancel', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (isMongoConnected()) {
      const appt = await AppointmentModel.findById(id);
      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }

      appt.status = 'cancelled';
      appt.cancelledAt = new Date();
      appt.cancellationReason = reason || 'Cancelled by patient';
      await appt.save();

      res.json({ success: true, appointment: appt });
    } else {
      const appt = memoryStore.appointments.find((a) => a._id === id);
      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }

      appt.status = 'cancelled';
      appt.cancelledAt = new Date();
      appt.cancellationReason = reason || 'Cancelled by patient';

      res.json({ success: true, appointment: appt });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 7. GET /api/doctors
apiRouter.get('/doctors', async (req: Request, res: Response) => {
  try {
    if (isMongoConnected()) {
      const doctors = await DoctorModel.find({ isActive: true }).populate('facilities');
      res.json({ success: true, doctors });
    } else {
      const doctors = memoryStore.doctors.map((d) => {
        const facs = memoryStore.facilities.filter((f) => d.facilities.includes(f._id));
        return { ...d, facilities: facs };
      });
      res.json({ success: true, doctors });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 8. GET /api/facilities
apiRouter.get('/facilities', async (req: Request, res: Response) => {
  try {
    if (isMongoConnected()) {
      const facilities = await FacilityModel.find({ isActive: true });
      res.json({ success: true, facilities });
    } else {
      res.json({ success: true, facilities: memoryStore.facilities });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 9. GET /api/doctors/:id/availability
apiRouter.get('/doctors/:id/availability', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (isMongoConnected()) {
      const availability = await DoctorAvailabilityModel.find({ doctorId: id, isActive: true })
        .populate('facilityId');
      res.json({ success: true, availability });
    } else {
      const availability = memoryStore.doctorAvailabilities
        .filter((a) => a.doctorId === id)
        .map((a) => {
          const fac = memoryStore.facilities.find((f) => f._id === a.facilityId);
          return { ...a, facilityId: fac };
        });
      res.json({ success: true, availability });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});

// 10. POST /api/patient/consultations/start (Initiate clinical encounter)
apiRouter.post('/patient/consultations/start', async (req: Request, res: Response) => {
  try {
    const patient = await getPatientContext(req);

    // Creates a new mock/live consultation requesting attention
    if (isMongoConnected()) {
      const doctor = await DoctorModel.findOne() || { _id: new mongoose.Types.ObjectId() };
      const facility = await FacilityModel.findOne() || { _id: new mongoose.Types.ObjectId() };
      
      const appt = await AppointmentModel.create({
        patientId: patient._id,
        doctorId: doctor._id,
        facilityId: facility._id,
        appointmentType: 'emergency',
        scheduledAt: new Date(),
        durationMins: 30,
        status: 'pending',
        bookedAt: new Date()
      });

      const newConsultation = await ConsultationModel.create({
        appointmentId: appt._id,
        patientId: patient._id,
        doctorId: doctor._id,
        facilityId: facility._id,
        status: 'draft',
        safetyStatus: 'CRITICAL', // Visual prominent warning for demo
        soapNote: {
          subjective: 'Emergency consultation requested by patient. Severe discomfort and elevated fatigue.',
          objective: 'Awaiting clinical diagnostics.',
          assessment: 'Triage stage - pending review.',
          plan: 'Immediate review by on-call physician.'
        },
        vitals: {
          recordedAt: new Date()
        }
      });

      res.json({ success: true, consultation: newConsultation });
    } else {
      const mockApptId = `appt-emergency-${Date.now()}`;
      const newAppt = {
        _id: mockApptId,
        patientId: patient._id,
        doctorId: 'doc-1',
        facilityId: 'fac-1',
        appointmentType: 'emergency',
        scheduledAt: new Date(),
        durationMins: 30,
        status: 'pending',
        bookedAt: new Date()
      };
      memoryStore.appointments.push(newAppt);

      const newConsultation = {
        _id: `con-emergency-${Date.now()}`,
        appointmentId: mockApptId,
        patientId: patient._id,
        doctorId: 'doc-1',
        facilityId: 'fac-1',
        status: 'draft',
        safetyStatus: 'CRITICAL',
        soapNote: {
          subjective: 'Emergency consultation requested by patient. Severe discomfort and elevated fatigue.',
          objective: 'Awaiting clinical diagnostics.',
          assessment: 'Triage stage - pending review.',
          plan: 'Immediate review by on-call physician.'
        },
        vitals: {
          recordedAt: new Date()
        },
        createdAt: new Date()
      };
      memoryStore.consultations.push(newConsultation);

      res.json({ success: true, consultation: newConsultation });
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal Server Error' });
  }
});
