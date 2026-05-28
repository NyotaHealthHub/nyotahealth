import mongoose, { Schema, model, type Document } from 'mongoose';

export interface ISoapNote {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  kstgLandmarks?: string[];
}

export interface IVitals {
  temperature?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  pulseRate?: number;
  spo2?: number;
  weight?: number;
  height?: number;
  recordedAt: Date;
}

export interface IMedication {
  name: string;
  frequency: string;
  durationDays: number;
  startDate: Date;
  notes?: string;
  isActive: boolean;
}

export interface IClinicalAudit {
  proposerOutput?: string;
  adversaryOutput?: string;
  mediatorOutput?: string;
  mustRuleOut?: string[];
  finalSafetyStatus: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  kstgGrounding?: string[];
  generatedAt: Date;
}

export interface IOverride {
  field: string;
  aiSuggested: string;
  doctorChose: string;
  rationale: string;
  overriddenAt: Date;
}

export interface IConsultation extends Document {
  appointmentId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  status: 'draft' | 'finalized';
  safetyStatus: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  soapNote: ISoapNote;
  vitals: IVitals;
  medications?: IMedication[];
  clinicalAudit?: IClinicalAudit;
  overrides?: IOverride[];
  finalizedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SoapNoteSchema = new Schema<ISoapNote>({
  subjective: { type: String, required: true },
  objective: { type: String, required: true },
  assessment: { type: String, required: true },
  plan: { type: String, required: true },
  kstgLandmarks: [String]
}, { _id: false });

const VitalsSchema = new Schema<IVitals>({
  temperature: Number,
  bloodPressureSystolic: Number,
  bloodPressureDiastolic: Number,
  pulseRate: Number,
  spo2: Number,
  weight: Number,
  height: Number,
  recordedAt: { type: Date, required: true }
}, { _id: false });

const MedicationSchema = new Schema<IMedication>({
  name: { type: String, required: true },
  frequency: { type: String, required: true },
  durationDays: { type: Number, required: true },
  startDate: { type: Date, required: true },
  notes: String,
  isActive: { type: Boolean, required: true, default: true }
}, { _id: false });

const ClinicalAuditSchema = new Schema<IClinicalAudit>({
  proposerOutput: String,
  adversaryOutput: String,
  mediatorOutput: String,
  mustRuleOut: [String],
  finalSafetyStatus: {
    type: String,
    required: true,
    enum: ['STABLE', 'MONITOR', 'HIGH_RISK', 'CRITICAL']
  },
  kstgGrounding: [String],
  generatedAt: { type: Date, required: true }
}, { _id: false });

const OverrideSchema = new Schema<IOverride>({
  field: { type: String, required: true },
  aiSuggested: { type: String, required: true },
  doctorChose: { type: String, required: true },
  rationale: { type: String, required: true },
  overriddenAt: { type: Date, required: true, default: Date.now }
}, { _id: false });

const ConsultationSchema = new Schema<IConsultation>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: 'Patient',
      required: true
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true
    },
    facilityId: {
      type: Schema.Types.ObjectId,
      ref: 'Facility',
      required: true
    },
    status: {
      type: String,
      required: true,
      enum: ['draft', 'finalized'],
      default: 'draft'
    },
    safetyStatus: {
      type: String,
      required: true,
      enum: ['STABLE', 'MONITOR', 'HIGH_RISK', 'CRITICAL']
    },
    soapNote: {
      type: SoapNoteSchema,
      required: true
    },
    vitals: {
      type: VitalsSchema,
      required: true
    },
    medications: [MedicationSchema],
    clinicalAudit: ClinicalAuditSchema,
    overrides: [OverrideSchema],
    finalizedAt: Date
  },
  {
    timestamps: true
  }
);

// Indexes
ConsultationSchema.index({ appointmentId: 1 }, { unique: true });
ConsultationSchema.index({ patientId: 1 });
ConsultationSchema.index({ patientId: 1, createdAt: -1 });

// Prevent updates to finalized consultations
ConsultationSchema.pre('save', function (this: any, next: any) {
  if (this.isModified('status') && this.status === 'finalized') {
    this.finalizedAt = new Date();
  }
  next();
});

export const Consultation = mongoose.models.Consultation || model<IConsultation>('Consultation', ConsultationSchema);
