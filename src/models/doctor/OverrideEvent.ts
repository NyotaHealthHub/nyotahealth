import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IOverrideEvent extends Document {
  encounterId: string; // Refers to Encounter.encounterId
  doctorId: string; // Refers to Doctor.persistentId
  timestamp: Date;
  aiRecommendation: string;
  kstgReference: string;
  doctorDecision: string;
  rationale: string;
  safetyStatusAtOverride: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  createdAt: Date;
}

const OverrideEventSchema = new Schema<IOverrideEvent>(
  {
    encounterId: {
      type: String,
      required: true
    },
    doctorId: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now
    },
    aiRecommendation: {
      type: String,
      required: true
    },
    kstgReference: {
      type: String,
      required: true
    },
    doctorDecision: {
      type: String,
      required: true
    },
    rationale: {
      type: String,
      required: true
    },
    safetyStatusAtOverride: {
      type: String,
      required: true,
      enum: ['STABLE', 'MONITOR', 'HIGH_RISK', 'CRITICAL']
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false } // Only set createdAt as per specs
  }
);

// Indexes
OverrideEventSchema.index({ doctorId: 1 });
OverrideEventSchema.index({ encounterId: 1 });
OverrideEventSchema.index({ doctorId: 1, encounterId: 1 });
OverrideEventSchema.index({ timestamp: 1 });

export const OverrideEvent =
  mongoose.models.DocDashboardOverrideEvent ||
  model<IOverrideEvent>('DocDashboardOverrideEvent', OverrideEventSchema);
