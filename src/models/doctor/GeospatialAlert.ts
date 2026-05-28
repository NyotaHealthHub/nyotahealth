import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IGeospatialAlert extends Document {
  alertId: string;
  condition: string; // e.g. 'Malaria'
  county: string;
  subCounty: string;
  caseTrend: 'spike' | 'stable' | 'declining';
  caseCount: number;
  isActive: boolean;
  issuedAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const GeospatialAlertSchema = new Schema<IGeospatialAlert>(
  {
    alertId: {
      type: String,
      required: true,
      unique: true
    },
    condition: {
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
    caseTrend: {
      type: String,
      required: true,
      enum: ['spike', 'stable', 'declining']
    },
    caseCount: {
      type: Number,
      required: true
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true
    },
    issuedAt: {
      type: Date,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Indexes
GeospatialAlertSchema.index({ alertId: 1 }, { unique: true });
GeospatialAlertSchema.index({ county: 1, subCounty: 1 });
GeospatialAlertSchema.index({ isActive: 1 });
GeospatialAlertSchema.index({ expiresAt: 1 });

export const GeospatialAlert =
  mongoose.models.DocDashboardGeospatialAlert ||
  model<IGeospatialAlert>('DocDashboardGeospatialAlert', GeospatialAlertSchema);
