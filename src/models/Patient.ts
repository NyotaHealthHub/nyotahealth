import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IEmergencyContact {
  name?: string;
  relationship?: string;
  phone?: string;
}

export interface IPatient extends Document {
  userId: mongoose.Types.ObjectId;
  patientId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  bloodType?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  phone?: string;
  facilities: mongoose.Types.ObjectId[];
  emergencyContact?: IEmergencyContact;
  createdAt: Date;
  updatedAt: Date;
  age: number;
  fullName: string;
}

const PatientSchema = new Schema<IPatient>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    patientId: {
      type: String,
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
    dateOfBirth: {
      type: Date,
      required: true
    },
    gender: {
      type: String,
      required: true,
      enum: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    phone: String,
    facilities: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Facility',
        required: true
      }
    ],
    emergencyContact: {
      name: String,
      relationship: String,
      phone: String
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for age
PatientSchema.virtual('age').get(function (this: IPatient) {
  if (!this.dateOfBirth) return 0;
  const diff = Date.now() - this.dateOfBirth.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
});

// Virtual for fullName
PatientSchema.virtual('fullName').get(function (this: IPatient) {
  return `${this.firstName} ${this.lastName}`;
});

// Pre-save hook to auto-generate patientId in format NYT-XXXXX if not provided
PatientSchema.pre('validate', function (this: any, next: any) {
  if (!this.patientId) {
    const chars = '0123456789';
    let randomNum = '';
    for (let i = 0; i < 5; i++) {
      randomNum += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.patientId = `NYT-${randomNum}`;
  }
  next();
});

export const Patient = mongoose.models.Patient || model<IPatient>('Patient', PatientSchema);
