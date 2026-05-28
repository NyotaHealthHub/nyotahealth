import { DoctorAnalytics } from '../../models/doctor/DoctorAnalytics.js';

const AnalyticsModel = DoctorAnalytics as any;

export const analyticsService = {
  /**
   * Reads performance analytics for a specific doctor.
   * Access control: private to the doctor and supervisors/admins.
   */
  async getPerformanceMetrics(doctorId: string, period: 'daily' | 'weekly' | 'monthly' = 'monthly'): Promise<any> {
    if (!doctorId) {
      throw new Error('Doctor ID is required to fetch performance metrics.');
    }

    // Retrieve analytics documents sorted by period start
    const records = await AnalyticsModel.find({ doctorId, period }).sort({ periodStart: -1 });

    const latest = records[0] || {
      totalEncounters: 0,
      finalisedEncounters: 0,
      cancelledEncounters: 0,
      kstgAdherenceRate: 1.0,
      overrideCount: 0,
      averageEncounterDurationMins: 15,
      safetyStatusBreakdown: { stable: 0, monitor: 0, highRisk: 0, critical: 0 },
      topConditions: []
    };

    // Calculate overall aggregates / trend data for charts (last 30 days)
    const thirtyDaysTrend = records.slice(0, 30).map((r: any) => ({
      date: r.periodStart.toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }),
      total: r.totalEncounters,
      finalised: r.finalisedEncounters,
      adherence: Math.round(r.kstgAdherenceRate * 100)
    })).reverse();

    return {
      latest,
      trend: thirtyDaysTrend
    };
  }
};
