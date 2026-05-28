import mongoose, { Schema, model, type Document } from 'mongoose';
import { type ISubmittedVitals } from './Booking.js';

export interface ISoapContent {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
}

export interface ISoapNoteRecord {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  editedByDoctor: boolean;
  originalNote?: ISoapContent;
}

export interface IAuditSummary {
  kstgLandmark?: string;
  proposerFinding?: string;
  adversaryFinding?: string;
  mediatorFinding?: string;
  finalConfidence: number; // Between 0 and 1
}

export interface IEncounter extends Document {
  encounterId: string; // ENC-YYYYMMDD-XXXXX
  bookingRef: string; // Refers to Booking.bookingRef
  patientToken: string; // Refers to Patient.patientToken
  doctorId: string; // Refers to Doctor.persistentId
  startedAt?: Date;
  finalisedAt?: Date;
  status: 'awaiting' | 'in_progress' | 'finalised' | 'cancelled';
  safetyStatus?: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  submittedVitals?: ISubmittedVitals;
  chiefComplaint?: string;
  soapNote?: ISoapNoteRecord;
  auditSummary?: IAuditSummary;
  hasOverride: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SoapContentSchema = new Schema<ISoapContent>({
  subjective: { type: String, required: true },
  objective: { type: String, required: true },
  assessment: { type: String, required: true },
  plan: { type: String, required: true }
}, { _id: false });

const SoapNoteRecordSchema = new Schema<ISoapNoteRecord>({
  subjective: { type: String, required: true },
  objective: { type: String, required: true },
  assessment: { type: String, required: true },
  plan: { type: String, required: true },
  editedByDoctor: { type: Boolean, required: true, default: false },
  originalNote: SoapContentSchema
}, { _id: false });

const AuditSummarySchema = new Schema<IAuditSummary>({
  kstgLandmark: String,
  proposerFinding: String,
  adversaryFinding: String,
  mediatorFinding: String,
  finalConfidence: { type: Number, required: true, default: 1.0, min: 0, max: 1 }
}, { _id: false });

const SubmittedVitalsSchema = new Schema<ISubmittedVitals>({
  temperatureCelsius: Number,
  bloodPressureSystolic: Number,
  bloodPressureDiastolic: Number,
  pulseRate: Number,
  weightKg: Number
}, { _id: false });

const EncounterSchema = new Schema<IEncounter>(
  {
    encounterId: {
      type: String,
      required: true,
      unique: true
    },
    bookingRef: {
      type: String,
      required: true
    },
    patientToken: {
      type: String,
      required: true
    },
    doctorId: {
      type: String,
      required: true
    },
    startedAt: Date,
    finalisedAt: Date,
    status: {
      type: String,
      required: true,
      enum: ['awaiting', 'in_progress', 'finalised', 'cancelled'],
      default: 'awaiting'
    },
    safetyStatus: {
      type: String,
      enum: ['STABLE', 'MONITOR', 'HIGH_RISK', 'CRITICAL']
    },
    submittedVitals: SubmittedVitalsSchema,
    chiefComplaint: String,
    soapNote: SoapNoteRecordSchema,
    auditSummary: AuditSummarySchema,
    hasOverride: {
      type: Boolean,
      required: true,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Indexes
EncounterSchema.index({ encounterId: 1 }, { unique: true });
EncounterSchema.index({ patientToken: 1 });
EncounterSchema.index({ doctorId: 1 });
EncounterSchema.index({ doctorId: 1, status: 1 });
EncounterSchema.index({ patientToken: 1, doctorId: 1 });
EncounterSchema.index({ finalisedAt: 1 });

export const Encounter =
  mongoose.models.DocDashboardEncounter ||
  model<IEncounter>('DocDashboardEncounter', EncounterSchema);
