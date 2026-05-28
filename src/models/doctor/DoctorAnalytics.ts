import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IConditionFrequency {
  condition: string;
  count: number;
}

export interface ISafetyStatusBreakdown {
  stable: number;
  monitor: number;
  highRisk: number;
  critical: number;
}

export interface IDoctorAnalytics extends Document {
  doctorId: string; // Refers to Doctor.persistentId
  period: 'daily' | 'weekly' | 'monthly';
  periodStart: Date;
  totalEncounters: number;
  finalisedEncounters: number;
  cancelledEncounters: number;
  kstgAdherenceRate: number; // between 0 and 1
  overrideCount: number;
  averageEncounterDurationMins?: number;
  safetyStatusBreakdown: ISafetyStatusBreakdown;
  topConditions: IConditionFrequency[];
  createdAt: Date;
  updatedAt: Date;
}

const ConditionFrequencySchema = new Schema<IConditionFrequency>({
  condition: { type: String, required: true },
  count: { type: Number, required: true, default: 0 }
}, { _id: false });

const SafetyStatusBreakdownSchema = new Schema<ISafetyStatusBreakdown>({
  stable: { type: Number, required: true, default: 0 },
  monitor: { type: Number, required: true, default: 0 },
  highRisk: { type: Number, required: true, default: 0 },
  critical: { type: Number, required: true, default: 0 }
}, { _id: false });

const DoctorAnalyticsSchema = new Schema<IDoctorAnalytics>(
  {
    doctorId: {
      type: String,
      required: true
    },
    period: {
      type: String,
      required: true,
      enum: ['daily', 'weekly', 'monthly']
    },
    periodStart: {
      type: Date,
      required: true
    },
    totalEncounters: {
      type: Number,
      required: true,
      default: 0
    },
    finalisedEncounters: {
      type: Number,
      required: true,
      default: 0
    },
    cancelledEncounters: {
      type: Number,
      required: true,
      default: 0
    },
    kstgAdherenceRate: {
      type: Number,
      required: true,
      default: 1.0,
      min: 0,
      max: 1
    },
    overrideCount: {
      type: Number,
      required: true,
      default: 0
    },
    averageEncounterDurationMins: {
      type: Number,
      default: 0
    },
    safetyStatusBreakdown: {
      type: SafetyStatusBreakdownSchema,
      required: true,
      default: () => ({ stable: 0, monitor: 0, highRisk: 0, critical: 0 })
    },
    topConditions: {
      type: [ConditionFrequencySchema],
      required: true,
      default: []
    }
  },
  {
    timestamps: true
  }
);

// Indexes
DoctorAnalyticsSchema.index({ doctorId: 1 });
DoctorAnalyticsSchema.index({ doctorId: 1, period: 1, periodStart: 1 }, { unique: true });

export const DoctorAnalytics =
  mongoose.models.DocDashboardDoctorAnalytics ||
  model<IDoctorAnalytics>('DocDashboardDoctorAnalytics', DoctorAnalyticsSchema);
