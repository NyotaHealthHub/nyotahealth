import { Encounter } from '../../models/doctor/Encounter.js';
import { Booking } from '../../models/doctor/Booking.js';
import { Patient } from '../../models/doctor/Patient.js';
import { DoctorEarnings } from '../../models/doctor/DoctorEarnings.js';
import { DoctorAnalytics } from '../../models/doctor/DoctorAnalytics.js';

const EncounterModel = Encounter as any;
const BookingModel = Booking as any;
const PatientModel = Patient as any;
const EarningsModel = DoctorEarnings as any;
const AnalyticsModel = DoctorAnalytics as any;

export const encounterService = {
  /**
   * Helper to verify if a doctor has an active or past finalised encounter with a patient.
   * Absolute boundary check.
   */
  async checkPriorEncounter(doctorId: string, patientToken: string): Promise<boolean> {
    const record = await EncounterModel.findOne({
      doctorId,
      patientToken,
      status: { $in: ['in_progress', 'finalised'] }
    });
    return !!record;
  },

  /**
   * Reads a patient record.
   * Prior encounter check: blocks access completely if the doctor hasn't accepted an active booking or has no prior finalized encounters.
   * If blocked, the doctor only sees what was submitted in the booking.
   */
  async getPatientProfile(doctorId: string, patientToken: string, bookingRef?: string): Promise<any> {
    const hasAccess = await this.checkPriorEncounter(doctorId, patientToken);

    if (!hasAccess) {
      if (bookingRef) {
        // Limited view: only chief complaint and vitals submitted in current booking
        const booking = await BookingModel.findOne({ bookingRef, doctorId });
        if (booking) {
          return {
            patientToken,
            restricted: true,
            chiefComplaint: booking.chiefComplaint,
            submittedVitals: booking.submittedVitals,
            patientNotes: booking.patientNotes
          };
        }
      }
      throw new Error('Access Denied: Prior encounter check failed. You cannot read this patient\'s background profile.');
    }

    const patient = await PatientModel.findOne({ patientToken });
    if (!patient) {
      throw new Error('Patient record not found.');
    }

    return patient;
  },

  /**
   * Get today's encounter queue for a specific doctor.
   */
  async getTodayQueue(doctorId: string): Promise<any[]> {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    return await EncounterModel.find({
      doctorId,
      createdAt: { $gte: todayStart, $lte: todayEnd }
    }).sort({ createdAt: 1 });
  },

  /**
   * Opens an accepted encounter.
   * State machine transition: awaiting -> in_progress.
   */
  async openEncounter(encounterId: string, doctorId: string): Promise<any> {
    const encounter = await EncounterModel.findOne({ encounterId, doctorId });
    if (!encounter) {
      throw new Error('Encounter record not found.');
    }

    if (encounter.status === 'awaiting') {
      encounter.status = 'in_progress';
      encounter.startedAt = new Date();
      await encounter.save();
    }

    return encounter;
  },

  /**
   * Modifies an encounter (Saves draft / SOAP notes edit / Audit details).
   * If edited by doctor, original SOAP is preserved in originalNote.
   */
  async modifyEncounter(
    encounterId: string,
    doctorId: string,
    update: {
      subjective: string;
      objective: string;
      assessment: string;
      plan: string;
      auditSummary?: any;
      safetyStatus?: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
      hasOverride?: boolean;
    }
  ): Promise<any> {
    const encounter = await EncounterModel.findOne({ encounterId, doctorId });
    if (!encounter) {
      throw new Error('Encounter record not found.');
    }

    if (encounter.status !== 'in_progress') {
      throw new Error('Writes are only permitted during active in_progress encounters.');
    }

    // SOAP edits logic
    const currentSoap = encounter.soapNote || { subjective: '', objective: '', assessment: '', plan: '', editedByDoctor: false };
    const isDifferent =
      currentSoap.subjective !== update.subjective ||
      currentSoap.objective !== update.objective ||
      currentSoap.assessment !== update.assessment ||
      currentSoap.plan !== update.plan;

    if (isDifferent) {
      // If editing for the first time, preserve the original AI-generated note
      if (!currentSoap.editedByDoctor) {
        encounter.soapNote = {
          subjective: update.subjective,
          objective: update.objective,
          assessment: update.assessment,
          plan: update.plan,
          editedByDoctor: true,
          originalNote: {
            subjective: currentSoap.subjective || 'Pre-evaluation subjective',
            objective: currentSoap.objective || 'Pre-evaluation objective',
            assessment: currentSoap.assessment || 'Pre-evaluation assessment',
            plan: currentSoap.plan || 'Pre-evaluation plan'
          }
        };
      } else {
        // Subsequent edits just update current note but keep the same originalNote backup
        encounter.soapNote.subjective = update.subjective;
        encounter.soapNote.objective = update.objective;
        encounter.soapNote.assessment = update.assessment;
        encounter.soapNote.plan = update.plan;
      }
    } else {
      // No change in SOAP
      encounter.soapNote = currentSoap;
    }

    if (update.auditSummary) encounter.auditSummary = update.auditSummary;
    if (update.safetyStatus) encounter.safetyStatus = update.safetyStatus;
    if (update.hasOverride !== undefined) encounter.hasOverride = update.hasOverride;

    await encounter.save();
    return encounter;
  },

  /**
   * Finalises and Locks an encounter (seals permanently).
   * State transitions: finalised (terminal).
   * Action items:
   * 1. Seals the record.
   * 2. Creates a billing entry.
   * 3. Updates performance analytics.
   * 4. Marks the booking as completed.
   */
  async finaliseEncounter(encounterId: string, doctorId: string): Promise<any> {
    const encounter = await EncounterModel.findOne({ encounterId, doctorId });
    if (!encounter) {
      throw new Error('Encounter record not found.');
    }

    if (encounter.status === 'finalised') {
      throw new Error('This encounter is already finalised and locked.');
    }

    encounter.status = 'finalised';
    encounter.finalisedAt = new Date();
    await encounter.save();

    // 1. Mark corresponding booking as completed
    await BookingModel.findOneAndUpdate(
      { bookingRef: encounter.bookingRef, doctorId },
      { status: 'completed' }
    );

    // 2. Trigger Billing / Earnings entry (10,000 KES fee per consultation)
    const amountDue = 10000;
    const earningsEntry = await EarningsModel.create({
      doctorId,
      encounterId: encounter.encounterId,
      patientToken: encounter.patientToken,
      serviceDate: new Date(),
      amountDue,
      currency: 'KES',
      paymentStatus: 'pending'
    });

    // 3. Update Performance Analytics
    await this.updateAnalyticsOnFinalise(doctorId, encounter);

    return { encounter, earningsEntry };
  },

  /**
   * Cancels an encounter.
   * State transitions: cancelled (terminal).
   */
  async cancelEncounter(encounterId: string, doctorId: string, reason: string): Promise<any> {
    const encounter = await EncounterModel.findOne({ encounterId, doctorId });
    if (!encounter) {
      throw new Error('Encounter record not found.');
    }

    if (encounter.status === 'finalised') {
      throw new Error('Finalised encounters cannot be cancelled.');
    }

    encounter.status = 'cancelled';
    await encounter.save();

    // Mark booking as cancelled
    await BookingModel.findOneAndUpdate(
      { bookingRef: encounter.bookingRef, doctorId },
      { status: 'cancelled', cancelReason: reason, cancelledBy: 'doctor' }
    );

    // Update cancelled analytics
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await AnalyticsModel.findOneAndUpdate(
      { doctorId, period: 'monthly', periodStart: today },
      { $inc: { cancelledEncounters: 1 } },
      { upsert: true }
    );

    return encounter;
  },

  /**
   * Internal helper to update Analytics on finalization of an encounter.
   */
  async updateAnalyticsOnFinalise(doctorId: string, encounter: any): Promise<void> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const condition = encounter.soapNote?.assessment || 'Malaria';
    const isAdherent = !encounter.hasOverride;
    const safetyStatusField = encounter.safetyStatus ? encounter.safetyStatus.toLowerCase() : 'stable';
    const safetyFieldMap: Record<string, string> = {
      stable: 'safetyStatusBreakdown.stable',
      monitor: 'safetyStatusBreakdown.monitor',
      high_risk: 'safetyStatusBreakdown.highRisk',
      critical: 'safetyStatusBreakdown.critical'
    };

    const safetyUpdateKey = safetyFieldMap[safetyStatusField] || 'safetyStatusBreakdown.stable';

    // Find monthly analytics document
    const analytics = await AnalyticsModel.findOne({ doctorId, period: 'monthly', periodStart: today });

    if (analytics) {
      analytics.totalEncounters += 1;
      analytics.finalisedEncounters += 1;
      if (encounter.hasOverride) {
        analytics.overrideCount += 1;
      }

      // Compute KSTG Adherence rate ( finalishedEncounters with no overrides / finalisedEncounters )
      const nonOverrideCount = (analytics.finalisedEncounters - analytics.overrideCount);
      analytics.kstgAdherenceRate = parseFloat((nonOverrideCount / analytics.finalisedEncounters).toFixed(2));

      // Safety Breakdown
      if (safetyStatusField === 'stable') analytics.safetyStatusBreakdown.stable += 1;
      if (safetyStatusField === 'monitor') analytics.safetyStatusBreakdown.monitor += 1;
      if (safetyStatusField === 'high_risk') analytics.safetyStatusBreakdown.highRisk += 1;
      if (safetyStatusField === 'critical') analytics.safetyStatusBreakdown.critical += 1;

      // Top conditions
      const condIndex = analytics.topConditions.findIndex((c: any) => c.condition === condition);
      if (condIndex > -1) {
        analytics.topConditions[condIndex].count += 1;
      } else {
        analytics.topConditions.push({ condition, count: 1 });
      }

      // Keep sorted by frequency
      analytics.topConditions.sort((a: any, b: any) => b.count - a.count);
      await analytics.save();
    } else {
      // Create new monthly document
      await AnalyticsModel.create({
        doctorId,
        period: 'monthly',
        periodStart: today,
        totalEncounters: 1,
        finalisedEncounters: 1,
        cancelledEncounters: 0,
        kstgAdherenceRate: isAdherent ? 1.0 : 0.0,
        overrideCount: isAdherent ? 0 : 1,
        averageEncounterDurationMins: 15,
        safetyStatusBreakdown: {
          stable: safetyStatusField === 'stable' ? 1 : 0,
          monitor: safetyStatusField === 'monitor' ? 1 : 0,
          highRisk: safetyStatusField === 'high_risk' ? 1 : 0,
          critical: safetyStatusField === 'critical' ? 1 : 0
        },
        topConditions: [{ condition, count: 1 }]
      });
    }
  }
};
