import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IFacility extends Document {
  name: string;
  type: 'clinic' | 'hospital' | 'lab' | 'pharmacy';
  address: {
    street: string;
    city: string;
    county: string;
    country: string;
  };
  location?: {
    type: string;
    coordinates: number[]; // [longitude, latitude]
  };
  phone?: string;
  email?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FacilitySchema = new Schema<IFacility>(
  {
    name: {
      type: String,
      required: true
    },
    type: {
      type: String,
      required: true,
      enum: ['clinic', 'hospital', 'lab', 'pharmacy']
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      county: { type: String, required: true },
      country: { type: String, required: true, default: 'Kenya' }
    },
    location: {
      type: {
        type: String,
        default: 'Point',
        enum: ['Point']
      },
      coordinates: {
        type: [Number] // [longitude, latitude]
      }
    },
    phone: String,
    email: String,
    isActive: {
      type: Boolean,
      required: true,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// GeoJSON 2dsphere index for geospatial queries
FacilitySchema.index({ 'location.coordinates': '2dsphere' });

export const Facility = mongoose.models.Facility || model<IFacility>('Facility', FacilitySchema);
