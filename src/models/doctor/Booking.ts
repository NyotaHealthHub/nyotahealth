import mongoose, { Schema, model, type Document } from 'mongoose';

export interface ISubmittedVitals {
  temperatureCelsius?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  pulseRate?: number;
  weightKg?: number;
}

export interface IBooking extends Document {
  bookingRef: string; // BK-YYYYMMDD-XXXXX
  patientToken: string; // Refers to Patient.patientToken
  doctorId: string; // Refers to Doctor.persistentId
  requestedAt: Date;
  scheduledFor: Date;
  chiefComplaint: string;
  urgencyLevel: 'routine' | 'urgent' | 'emergency';
  submittedVitals?: ISubmittedVitals;
  patientNotes?: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
  declineReason?: string;
  cancelReason?: string;
  cancelledBy?: 'doctor' | 'patient';
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SubmittedVitalsSchema = new Schema<ISubmittedVitals>({
  temperatureCelsius: Number,
  bloodPressureSystolic: Number,
  bloodPressureDiastolic: Number,
  pulseRate: Number,
  weightKg: Number
}, { _id: false });

const BookingSchema = new Schema<IBooking>(
  {
    bookingRef: {
      type: String,
      required: true,
      unique: true
    },
    patientToken: {
      type: String,
      required: true
    },
    doctorId: {
      type: String,
      required: true
    },
    requestedAt: {
      type: Date,
      required: true
    },
    scheduledFor: {
      type: Date,
      required: true
    },
    chiefComplaint: {
      type: String,
      required: true
    },
    urgencyLevel: {
      type: String,
      required: true,
      enum: ['routine', 'urgent', 'emergency']
    },
    submittedVitals: SubmittedVitalsSchema,
    patientNotes: String,
    status: {
      type: String,
      required: true,
      enum: ['pending', 'accepted', 'declined', 'cancelled', 'completed'],
      default: 'pending'
    },
    declineReason: String,
    cancelReason: String,
    cancelledBy: {
      type: String,
      enum: ['doctor', 'patient']
    },
    respondedAt: Date
  },
  {
    timestamps: true
  }
);

// Indexes
BookingSchema.index({ bookingRef: 1 }, { unique: true });
BookingSchema.index({ patientToken: 1 });
BookingSchema.index({ doctorId: 1 });
BookingSchema.index({ status: 1 });
BookingSchema.index({ scheduledFor: 1 });
BookingSchema.index({ doctorId: 1, status: 1 });
BookingSchema.index({ patientToken: 1, doctorId: 1 });

export const Booking =
  mongoose.models.DocDashboardBooking ||
  model<IBooking>('DocDashboardBooking', BookingSchema);
