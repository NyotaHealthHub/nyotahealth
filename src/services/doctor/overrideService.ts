import { OverrideEvent } from '../../models/doctor/OverrideEvent.js';
import { Encounter } from '../../models/doctor/Encounter.js';

const OverrideModel = OverrideEvent as any;
const EncounterModel = Encounter as any;

export const overrideService = {
  /**
   * Logs a clinical override event.
   * Updates the corresponding encounter record hasOverride to true.
   */
  async logOverride(data: {
    encounterId: string;
    doctorId: string;
    aiRecommendation: string;
    kstgReference: string;
    doctorDecision: string;
    rationale: string;
    safetyStatusAtOverride: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  }): Promise<any> {
    if (!data.rationale || data.rationale.trim().length < 10) {
      throw new Error('A detailed rationale (minimum 10 characters) is required to override clinical guidelines.');
    }

    // Create the audit log event
    const event = await OverrideModel.create({
      ...data,
      timestamp: new Date()
    });

    // Flag the encounter hasOverride value to true
    await EncounterModel.findOneAndUpdate(
      { encounterId: data.encounterId, doctorId: data.doctorId },
      { hasOverride: true }
    );

    return event;
  },

  /**
   * Reads override logs for a doctor.
   * Access constraint: Private to the doctor, supervisors, and admins.
   */
  async getDoctorOverrides(doctorId: string): Promise<any[]> {
    if (!doctorId) {
      throw new Error('Doctor ID is required to fetch override events.');
    }
    return await OverrideModel.find({ doctorId }).sort({ timestamp: -1 });
  }
};
