import mongoose, { Schema, model, type Document } from 'mongoose';

// Simple helper functions to simulate encryption-at-rest for fullName and licenceNumber
export function encryptField(val: string | undefined): string | undefined {
  if (!val) return val;
  if (val.startsWith('ENC:')) return val;
  return `ENC:${Buffer.from(val).toString('base64')}`;
}

export function decryptField(val: string | undefined): string | undefined {
  if (!val) return val;
  if (!val.startsWith('ENC:')) return val;
  return Buffer.from(val.substring(4), 'base64').toString('utf8');
}

export interface IDoctor extends Document {
  persistentId: string; // NPR-XXXXX format
  fullName: string;
  licenceNumber: string;
  specialisation: string;
  facility: string;
  county: string;
  subCounty: string;
  verificationStatus: 'pending' | 'verified' | 'suspended';
  verifiedAt?: Date;
  isOnline: boolean;
  lastSeenAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DoctorSchema = new Schema<IDoctor>(
  {
    persistentId: {
      type: String,
      required: true,
      unique: true
    },
    fullName: {
      type: String,
      required: true,
      get: decryptField,
      set: encryptField
    },
    licenceNumber: {
      type: String,
      required: true,
      unique: true,
      get: decryptField,
      set: encryptField
    },
    specialisation: {
      type: String,
      required: true
    },
    facility: {
      type: String,
      required: true
    },
    county: {
      type: String,
      required: true
    },
    subCounty: {
      type: String,
      required: true
    },
    verificationStatus: {
      type: String,
      required: true,
      enum: ['pending', 'verified', 'suspended'],
      default: 'pending'
    },
    verifiedAt: Date,
    isOnline: {
      type: Boolean,
      required: true,
      default: false
    },
    lastSeenAt: Date
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
  }
);

// Indexes
DoctorSchema.index({ persistentId: 1 }, { unique: true });
DoctorSchema.index({ licenceNumber: 1 }, { unique: true });
DoctorSchema.index({ verificationStatus: 1 });
DoctorSchema.index({ county: 1, subCounty: 1 });

export const Doctor = mongoose.models.DocDashboardDoctor || model<IDoctor>('DocDashboardDoctor', DoctorSchema);
