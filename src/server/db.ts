import mongoose from 'mongoose';
import { Facility as FacilityRaw } from '../models/Facility.js';
import { Doctor as DoctorRaw } from '../models/Doctor.js';
import { DoctorAvailability as DoctorAvailabilityRaw } from '../models/DoctorAvailability.js';
import { User as UserRaw } from '../models/User.js';

const Facility = FacilityRaw as any;
const Doctor = DoctorRaw as any;
const DoctorAvailability = DoctorAvailabilityRaw as any;
const User = UserRaw as any;

export async function connectDatabase(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nyotahealth';

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('MongoDB connected successfully.');
    await seedInitialData();
  } catch (err) {
    console.warn('Could not connect to MongoDB:', err instanceof Error ? err.message : err);
    console.warn('Running with dynamic mock state fallback.');
  }
}

async function seedInitialData(): Promise<void> {
  try {
    // 1. Seed Facilities
    const facilityCount = await Facility.countDocuments();
    if (facilityCount === 0) {
      const f1 = await Facility.create({
        name: 'Nyota Health Nairobi Clinic',
        type: 'clinic',
        address: {
          street: '12 Ngong Road',
          city: 'Nairobi',
          county: 'Nairobi County',
          country: 'Kenya'
        },
        location: {
          type: 'Point',
          coordinates: [36.8219, -1.2921] // [lon, lat]
        },
        phone: '+254711000000',
        email: 'nairobi@nyotahealth.com',
        isActive: true
      });

      const f2 = await Facility.create({
        name: 'Nyota Health Mombasa Hospital',
        type: 'hospital',
        address: {
          street: '45 Nyerere Avenue',
          city: 'Mombasa',
          county: 'Mombasa County',
          country: 'Kenya'
        },
        location: {
          type: 'Point',
          coordinates: [39.6682, -4.0435]
        },
        phone: '+254722000000',
        email: 'mombasa@nyotahealth.com',
        isActive: true
      });

      console.log('Facilities seeded.');

      // 2. Seed Users & Doctors
      const usersAndDoctors = [
        {
          email: 'amina.patel@nyotahealth.com',
          firstName: 'Amina',
          lastName: 'Patel',
          title: 'Dr.',
          specialisation: 'Internal Medicine',
          licenseNumber: 'KMPDC-A123',
          persistentPractitionerId: 'persistent-doc-amina',
          facilities: [f1._id]
        },
        {
          email: 'samuel.mensah@nyotahealth.com',
          firstName: 'Samuel',
          lastName: 'Mensah',
          title: 'Dr.',
          specialisation: 'Cardiology',
          licenseNumber: 'KMPDC-S456',
          persistentPractitionerId: 'persistent-doc-samuel',
          facilities: [f1._id]
        },
        {
          email: 'lila.okoye@nyotahealth.com',
          firstName: 'Lila',
          lastName: 'Okoye',
          title: 'Dr.',
          specialisation: 'Pediatrics',
          licenseNumber: 'KMPDC-L789',
          persistentPractitionerId: 'persistent-doc-lila',
          facilities: [f2._id]
        },
        {
          email: 'karim.yusuf@nyotahealth.com',
          firstName: 'Karim',
          lastName: 'Yusuf',
          title: 'Dr.',
          specialisation: 'Family Medicine',
          licenseNumber: 'KMPDC-K012',
          persistentPractitionerId: 'persistent-doc-karim',
          facilities: [f1._id, f2._id]
        }
      ];

      for (const item of usersAndDoctors) {
        const user = await User.create({
          email: item.email,
          passwordHash: 'seeded-hash-not-real',
          role: 'doctor',
          isActive: true
        });

        const doc = await Doctor.create({
          userId: user._id,
          firstName: item.firstName,
          lastName: item.lastName,
          title: item.title,
          specialisation: item.specialisation,
          licenseNumber: item.licenseNumber,
          persistentPractitionerId: item.persistentPractitionerId,
          facilities: item.facilities,
          isActive: true
        });

        for (const facId of item.facilities) {
          await DoctorAvailability.create({
            doctorId: doc._id,
            facilityId: facId,
            slotDurationMins: 30,
            isActive: true,
            weeklySchedule: [
              { day: 'monday', isWorking: true, startTime: '08:00', endTime: '17:00' },
              { day: 'tuesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
              { day: 'wednesday', isWorking: true, startTime: '08:00', endTime: '17:00' },
              { day: 'thursday', isWorking: true, startTime: '08:00', endTime: '17:00' },
              { day: 'friday', isWorking: true, startTime: '08:00', endTime: '17:00' }
            ]
          });
        }
      }

      console.log('Doctors and Availability seeded.');
    }
  } catch (seedErr) {
    console.error('Error seeding initial data:', seedErr);
  }
}
