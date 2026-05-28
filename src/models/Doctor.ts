import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IDoctor extends Document {
  userId: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  title: string;
  specialisation: string;
  licenseNumber: string;
  phone?: string;
  facilities: mongoose.Types.ObjectId[];
  persistentPractitionerId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  fullName: string;
}

const DoctorSchema = new Schema<IDoctor>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    firstName: {
      type: String,
      required: true
    },
    lastName: {
      type: String,
      required: true
    },
    title: {
      type: String,
      required: true
    },
    specialisation: {
      type: String,
      required: true
    },
    licenseNumber: {
      type: String,
      required: true,
      unique: true
    },
    phone: String,
    facilities: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Facility',
        required: true
      }
    ],
    persistentPractitionerId: {
      type: String,
      required: true,
      unique: true
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for fullName
DoctorSchema.virtual('fullName').get(function (this: IDoctor) {
  return `${this.title} ${this.firstName} ${this.lastName}`;
});

// Indexes
DoctorSchema.index({ licenseNumber: 1 }, { unique: true, sparse: true });
DoctorSchema.index({ facilities: 1 });

export const Doctor = mongoose.models.Doctor || model<IDoctor>('Doctor', DoctorSchema);
