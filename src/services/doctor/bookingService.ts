import { Booking } from '../../models/doctor/Booking.js';
import { Encounter } from '../../models/doctor/Encounter.js';

const BookingModel = Booking as any;
const EncounterModel = Encounter as any;

export const bookingService = {
  /**
   * Get all pending booking requests directed at a specific doctor.
   * Also determines if each patient is a "returning patient" by checking for past finalized encounters.
   */
  async getPendingRequests(doctorId: string): Promise<any[]> {
    if (!doctorId) {
      throw new Error('Doctor ID is required to read booking requests.');
    }

    const bookings = await BookingModel.find({ doctorId, status: 'pending' }).sort({ requestedAt: 1 });
    const results = [];

    for (const booking of bookings) {
      // Prior finalized encounter check to show "Returning Patient" label safely without exposing names/PII
      const priorEncounter = await EncounterModel.findOne({
        doctorId,
        patientToken: booking.patientToken,
        status: 'finalised'
      });

      results.push({
        ...booking.toObject(),
        isReturningPatient: !!priorEncounter
      });
    }

    return results;
  },

  /**
   * Accepts a patient booking request.
   * State machine transition: pending -> accepted.
   * Also creates a corresponding encounter document with status 'awaiting'.
   */
  async acceptRequest(bookingId: string, doctorId: string): Promise<any> {
    const booking = await BookingModel.findById(bookingId);
    if (!booking) {
      throw new Error('Booking request not found.');
    }

    if (booking.doctorId !== doctorId) {
      throw new Error('Access Denied: You do not own this booking request.');
    }

    if (booking.status !== 'pending') {
      throw new Error('Booking request is no longer pending.');
    }

    booking.status = 'accepted';
    booking.respondedAt = new Date();
    await booking.save();

    // Create a new encounter in 'awaiting' state
    const encounterId = `ENC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(10000 + Math.random() * 90000)}`;
    const encounter = await EncounterModel.create({
      encounterId,
      bookingRef: booking.bookingRef,
      patientToken: booking.patientToken,
      doctorId: booking.doctorId,
      status: 'awaiting',
      submittedVitals: booking.submittedVitals,
      chiefComplaint: booking.chiefComplaint,
      hasOverride: false
    });

    return { booking, encounter };
  },

  /**
   * Declines a patient booking request.
   * State machine transition: pending -> declined.
   */
  async declineRequest(bookingId: string, doctorId: string, reason?: string): Promise<any> {
    const booking = await BookingModel.findById(bookingId);
    if (!booking) {
      throw new Error('Booking request not found.');
    }

    if (booking.doctorId !== doctorId) {
      throw new Error('Access Denied: You do not own this booking request.');
    }

    if (booking.status !== 'pending') {
      throw new Error('Booking request is no longer pending.');
    }

    booking.status = 'declined';
    booking.declineReason = reason || 'Capacity limit or scheduling conflict';
    booking.respondedAt = new Date();
    await booking.save();

    return booking;
  }
};
