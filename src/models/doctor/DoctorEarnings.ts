import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IDoctorEarnings extends Document {
  doctorId: string; // Refers to Doctor.persistentId
  encounterId: string; // Refers to Encounter.encounterId
  patientToken: string; // Non-PII patient token
  serviceDate: Date;
  amountDue: number;
  currency: string;
  paymentStatus: 'pending' | 'paid' | 'disputed' | 'refunded';
  paidAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DoctorEarningsSchema = new Schema<IDoctorEarnings>(
  {
    doctorId: {
      type: String,
      required: true
    },
    encounterId: {
      type: String,
      required: true,
      unique: true
    },
    patientToken: {
      type: String,
      required: true
    },
    serviceDate: {
      type: Date,
      required: true
    },
    amountDue: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      required: true,
      default: 'KES'
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: ['pending', 'paid', 'disputed', 'refunded'],
      default: 'pending'
    },
    paidAt: Date,
    notes: String
  },
  {
    timestamps: true
  }
);

// Indexes
DoctorEarningsSchema.index({ doctorId: 1 });
DoctorEarningsSchema.index({ encounterId: 1 }, { unique: true });
DoctorEarningsSchema.index({ paymentStatus: 1 });
DoctorEarningsSchema.index({ serviceDate: 1 });

export const DoctorEarnings =
  mongoose.models.DocDashboardDoctorEarnings ||
  model<IDoctorEarnings>('DocDashboardDoctorEarnings', DoctorEarningsSchema);
