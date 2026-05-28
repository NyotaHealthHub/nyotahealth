import mongoose, { Schema, model, type Document } from 'mongoose';
import { encryptField, decryptField } from './Doctor.js';

export interface IPatient extends Document {
  patientToken: string; // PT-YYYYMMDD-XXX format
  dateOfBirth: Date; // Encrypted at rest
  sex: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  county?: string;
  subCounty?: string;
  age: number;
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
    toJSON: { getters: true, virtuals: true },
    toObject: { getters: true, virtuals: true }
  }
);

// Virtual for age computed from decrypted dateOfBirth
PatientSchema.virtual('age').get(function (this: any) {
  if (!this.dateOfBirth) return 0;
  const dob = this.dateOfBirth instanceof Date ? this.dateOfBirth : new Date(this.dateOfBirth);
  const diff = Date.now() - dob.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
});

// Pre-save validation hook to auto-generate patientToken in format PT-YYYYMMDD-XXX if not provided
PatientSchema.pre('validate', function (this: any) {
  if (!this.patientToken) {
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(100 + Math.random() * 900); // 3 digits
    this.patientToken = `PT-${todayStr}-${randomNum}`;
  }
});

// Indexes
PatientSchema.index({ patientToken: 1 }, { unique: true });
PatientSchema.index({ county: 1, subCounty: 1 });

export const Patient =
  mongoose.models.DocDashboardPatient ||
  model<IPatient>('DocDashboardPatient', PatientSchema);
