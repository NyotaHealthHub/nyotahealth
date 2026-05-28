import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IWeeklySchedule {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  isWorking: boolean;
  startTime: string;
  endTime: string;
  breakStart?: string;
  breakEnd?: string;
}

export interface IAvailabilityOverride {
  date: Date;
  isAvailable: boolean;
  startTime?: string;
  endTime?: string;
  reason?: string;
}

export interface IDoctorAvailability extends Document {
  doctorId: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  slotDurationMins: number;
  isActive: boolean;
  weeklySchedule: IWeeklySchedule[];
  overrides?: IAvailabilityOverride[];
  createdAt: Date;
  updatedAt: Date;
}

const WeeklyScheduleSchema = new Schema<IWeeklySchedule>({
  day: {
    type: String,
    required: true,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  },
  isWorking: {
    type: Boolean,
    required: true,
    default: true
  },
  startTime: {
    type: String,
    required: true
  },
  endTime: {
    type: String,
    required: true
  },
  breakStart: String,
  breakEnd: String
}, { _id: false });

const OverrideSchema = new Schema<IAvailabilityOverride>({
  date: {
    type: Date,
    required: true
  },
  isAvailable: {
    type: Boolean,
    required: true
  },
  startTime: String,
  endTime: String,
  reason: String
}, { _id: false });

const DoctorAvailabilitySchema = new Schema<IDoctorAvailability>(
  {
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
    slotDurationMins: {
      type: Number,
      required: true,
      default: 30
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true
    },
    weeklySchedule: {
      type: [WeeklyScheduleSchema],
      required: true
    },
    overrides: [OverrideSchema]
  },
  {
    timestamps: true
  }
);

// Unique compound index
DoctorAvailabilitySchema.index({ doctorId: 1, facilityId: 1 }, { unique: true });

export const DoctorAvailability =
  mongoose.models.DoctorAvailability ||
  model<IDoctorAvailability>('DoctorAvailability', DoctorAvailabilitySchema);
