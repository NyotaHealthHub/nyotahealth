import mongoose, { Schema, model, type Document } from 'mongoose';
import { encryptField, decryptField } from './Doctor.js';

export interface IPatient extends Document {
  patientToken: string; // PT-YYYYMMDD-XXX format
  dateOfBirth: Date; // Encrypted at rest
  sex: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  county?: string;
  subCounty?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PatientSchema = new Schema<IPatient>(
  {
    patientToken: {
      type: String,
      required: true,
      unique: true
    },
    dateOfBirth: {
      type: Schema.Types.Mixed, // Stored as encrypted String, mapped to Date dynamically
      required: true,
      get: (v: any) => {
        if (!v) return v;
        const decrypted = decryptField(v);
        return decrypted ? new Date(decrypted) : null;
      },
      set: (v: any) => {
        if (!v) return v;
        const dateStr = v instanceof Date ? v.toISOString() : new Date(v).toISOString();
        return encryptField(dateStr);
      }
    },
    sex: {
      type: String,
      required: true,
      enum: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    county: String,
    subCounty: String
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
  }
);

// Indexes
PatientSchema.index({ patientToken: 1 }, { unique: true });
PatientSchema.index({ county: 1, subCounty: 1 });

export const Patient =
  mongoose.models.DocDashboardPatient ||
  model<IPatient>('DocDashboardPatient', PatientSchema);
