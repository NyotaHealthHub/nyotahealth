import mongoose, { Schema, model, type Document } from 'mongoose';

export interface IRescheduleEntry {
  previousScheduledAt: Date;
  newScheduledAt: Date;
  rescheduledAt: Date;
  rescheduledBy: mongoose.Types.ObjectId;
}

export interface IAppointment extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  facilityId: mongoose.Types.ObjectId;
  appointmentType: 'general_consultation' | 'follow_up' | 'lab_review' | 'specialist' | 'emergency';
  scheduledAt: Date;
  durationMins: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  bookedAt: Date;
  bookingRef?: string;
  cancelledAt?: Date;
  cancellationReason?: string;
  rescheduleHistory?: IRescheduleEntry[];
  consultationId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RescheduleEntrySchema = new Schema<IRescheduleEntry>({
  previousScheduledAt: {
    type: Date,
    required: true
  },
  newScheduledAt: {
    type: Date,
    required: true
  },
  rescheduledAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  rescheduledBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { _id: false });

const AppointmentSchema = new Schema<IAppointment>(
  {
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
    appointmentType: {
      type: String,
      required: true,
      enum: ['general_consultation', 'follow_up', 'lab_review', 'specialist', 'emergency']
    },
    scheduledAt: {
      type: Date,
      required: true
    },
    durationMins: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'],
      default: 'pending'
    },
    bookingRef: {
      type: String
    },
    bookedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    cancelledAt: Date,
    cancellationReason: String,
    rescheduleHistory: [RescheduleEntrySchema],
    consultationId: {
      type: Schema.Types.ObjectId,
      ref: 'Consultation'
    }
  },
  {
    timestamps: true
  }
);

// Compound and standard indexes
AppointmentSchema.index({ patientId: 1, scheduledAt: 1 });
AppointmentSchema.index({ doctorId: 1, facilityId: 1, scheduledAt: 1 });
AppointmentSchema.index({ status: 1 });

export const Appointment = mongoose.models.Appointment || model<IAppointment>('Appointment', AppointmentSchema);
