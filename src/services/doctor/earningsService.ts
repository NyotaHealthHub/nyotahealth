import { DoctorEarnings } from '../../models/doctor/DoctorEarnings.js';

const EarningsModel = DoctorEarnings as any;

export const earningsService = {
  /**
   * Get earnings records and summaries for a specific doctor.
   * Access control: private to that doctor.
   */
  async getDoctorBilling(doctorId: string): Promise<any> {
    if (!doctorId) {
      throw new Error('Doctor ID is required to fetch billing records.');
    }

    const bills = await EarningsModel.find({ doctorId }).sort({ serviceDate: -1 });

    let totalEarnedAllTime = 0;
    let totalEarnedThisMonth = 0;
    let totalPending = 0;

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    for (const bill of bills) {
      const billDate = new Date(bill.serviceDate);
      
      // Calculate totals
      if (bill.paymentStatus === 'paid') {
        totalEarnedAllTime += bill.amountDue;
        if (billDate.getMonth() === currentMonth && billDate.getFullYear() === currentYear) {
          totalEarnedThisMonth += bill.amountDue;
        }
      } else if (bill.paymentStatus === 'pending') {
        totalPending += bill.amountDue;
      }
    }

    return {
      entries: bills,
      summary: {
        totalEarnedThisMonth,
        totalPending,
        totalEarnedAllTime
      }
    };
  }
};
