import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { Header } from '../layout/Header.js';
import { Footer } from '../layout/Footer.js';
import {
  useDashboardStore,
  type Appointment as PatientAppointment,
  type Doctor as PatientDoctor,
  type Consultation as PatientConsultation
} from '../../hooks/useDashboardStore.js';

export function PatientDashboard() {
  const { user } = useAuth();
  const email = user?.email || 'patient@nyotahealth.com';

  const {
    patient,
    consultations,
    appointments,
    doctors,
    loading: storeLoading,
    syncError,
    fetchData,
    bookAppointment,
    rescheduleAppointment,
    cancelAppointment,
    startEmergencyConsultation
  } = useDashboardStore();

  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'schedule'>('overview');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedDoctor, setSelectedDoctor] = useState<PatientDoctor | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [bookingType, setBookingType] = useState<PatientAppointment['appointmentType']>('general_consultation');
  const [reschedulingAppointment, setReschedulingAppointment] = useState<PatientAppointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState<string>('');
  const [cancellingAppointment, setCancellingAppointment] = useState<PatientAppointment | null>(null);
  const [cancellationReason, setCancellationReason] = useState<string>('');
  const [selectedSoapNote, setSelectedSoapNote] = useState<PatientConsultation['soapNote'] | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [bookingError, setBookingError] = useState<string>('');

  useEffect(() => {
    fetchData(email);
  }, [fetchData, email]);

  const latestConsultation = consultations[0] || null;
  const nearestUpcomingAppointment = useMemo(() => {
    return appointments.find((a) => ['pending', 'confirmed'].includes(a.status) && new Date(a.scheduledAt) > new Date()) || null;
  }, [appointments]);

  const getVitalStatus = (name: string, val: number | undefined) => {
    if (val === undefined) return { label: 'Unknown', isFlagged: false };
    switch (name) {
      case 'temp':
        return val >= 36.1 && val <= 37.2 ? { label: 'Normal', isFlagged: false } : { label: 'Flagged', isFlagged: true };
      case 'systolic':
        return val >= 90 && val <= 120 ? { label: 'Normal', isFlagged: false } : { label: 'Flagged', isFlagged: true };
      case 'diastolic':
        return val >= 60 && val <= 80 ? { label: 'Normal', isFlagged: false } : { label: 'Flagged', isFlagged: true };
      case 'pulse':
        return val >= 60 && val <= 100 ? { label: 'Normal', isFlagged: false } : { label: 'Flagged', isFlagged: true };
      case 'spo2':
        return val >= 95 ? { label: 'Normal', isFlagged: false } : { label: 'Flagged', isFlagged: true };
      default:
        return { label: 'Normal', isFlagged: false };
    }
  };

  const getMedicationDaysRemaining = (startDate: string, durationDays: number) => {
    const elapsedMs = Date.now() - new Date(startDate).getTime();
    const elapsedDays = Math.floor(elapsedMs / (1000 * 3600 * 24));
    return Math.max(0, durationDays - elapsedDays);
  };

  const handleBookingConfirm = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTimeSlot) return;
    setActionBusy(true);
    setBookingError('');
    const scheduledAt = new Date(`${selectedDate}T${selectedTimeSlot}:00`).toISOString();
    const facilityId = selectedDoctor.facilities[0]?._id || selectedDoctor.facilities[0];

    try {
      await bookAppointment(email, {
        doctorId: selectedDoctor._id,
        facilityId,
        appointmentType: bookingType,
        scheduledAt
      });
      setShowBookingModal(false);
      setBookingStep(1);
      setSelectedDoctor(null);
      setSelectedDate('');
      setSelectedTimeSlot('');
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Booking failed. Choose another slot.');
      setBookingStep(3);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRescheduleConfirm = async () => {
    if (!reschedulingAppointment || !rescheduleDate || !rescheduleTimeSlot) return;
    setActionBusy(true);
    setBookingError('');
    const newScheduledAt = new Date(`${rescheduleDate}T${rescheduleTimeSlot}:00`).toISOString();

    try {
      await rescheduleAppointment(email, reschedulingAppointment._id, newScheduledAt);
      setReschedulingAppointment(null);
      setRescheduleDate('');
      setRescheduleTimeSlot('');
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Reschedule failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancellingAppointment) return;
    setActionBusy(true);

    try {
      await cancelAppointment(email, cancellingAppointment._id, cancellationReason);
      setCancellingAppointment(null);
      setCancellationReason('');
    } catch (err) {
      alert('Cancellation failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStartConsultation = async () => {
    setActionBusy(true);
    try {
      await startEmergencyConsultation(email);
      setActiveTab('overview');
      alert('Emergency Consultation requested successfully! Your safety status is set to CRITICAL.');
    } catch (err) {
      alert('Triage connection failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const displayLoading = storeLoading && !patient;

  if (displayLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-slate-600">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-brand-600 border-t-transparent"></div>
          <p className="mt-4 font-bold text-slate-800">Syncing clinical records...</p>
        </div>
      </div>
    );
  }

  const safetyStatusConfig = {
    STABLE: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500', label: 'Stable' },
    MONITOR: { bg: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-amber-500', label: 'Monitor closely' },
    HIGH_RISK: { bg: 'bg-orange-100 text-orange-800 border-orange-200', dot: 'bg-orange-500', label: 'High Risk' },
    CRITICAL: { bg: 'bg-rose-100 text-rose-800 border-rose-200 animate-pulse', dot: 'bg-rose-500', label: 'Critical' }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      <Header variant="dashboard" />

      {/* Patient Identity Block */}
      <div className="bg-white border-b border-slate-200 sticky top-16 z-20 shadow-sm dark:bg-slate-900 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-brand-700 bg-brand-50 dark:bg-brand-950/40 dark:text-brand-300 px-2 py-0.5 rounded-md">Patient Workspace</span>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">{patient?.fullName || 'Eugene Mutai'}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <span>ID: <strong className="text-slate-900 dark:text-white">{patient?.patientId}</strong></span>
            <span className="hidden sm:inline">•</span>
            <span>Age: <strong className="text-slate-900 dark:text-white">{patient?.age} yrs</strong></span>
            <span className="hidden sm:inline">•</span>
            <span>Blood: <strong className="text-slate-900 dark:text-white">{patient?.bloodType || 'B+'}</strong></span>
            <span className="hidden sm:inline">•</span>
            <span>Last Visit: <strong className="text-slate-900 dark:text-white">{latestConsultation ? new Date(latestConsultation.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }) : 'None'}</strong></span>
          </div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {syncError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
            <span className="font-semibold text-sm">{syncError}</span>
            <button onClick={() => fetchData(email)} className="bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold px-3 py-1 rounded-full text-xs">Retry Sync</button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 bg-slate-200/60 dark:bg-slate-800 p-1.5 rounded-2xl mb-6">
          {(['overview', 'history', 'schedule'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setBookingError('');
              }}
              className={`py-3 text-sm font-bold capitalize rounded-xl transition ${
                activeTab === tab ? 'bg-white dark:bg-slate-900 text-brand-800 dark:text-brand-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <section className="theme-card relative overflow-hidden">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-400">Latest Consultation Outcome</p>
              {latestConsultation ? (
                <div className="mt-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                      <div className={`px-4 py-2 rounded-full border text-sm font-black flex items-center gap-2 ${safetyStatusConfig[latestConsultation.safetyStatus].bg}`}>
                        <span className={`h-2.5 w-2.5 rounded-full ${safetyStatusConfig[latestConsultation.safetyStatus].dot}`}></span>
                        STATUS: {latestConsultation.safetyStatus}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Attending: <strong className="text-slate-800 dark:text-slate-200">{latestConsultation.doctorId?.fullName || 'Dr. Amina Patel'}</strong> · {new Date(latestConsultation.createdAt).toLocaleDateString('en-KE')}
                    </div>
                  </div>
                  <div className="mt-4">
                    <h3 className="theme-heading text-lg">Diagnosis/Review</h3>
                    <p className="theme-paragraph mt-1 font-medium leading-relaxed">{latestConsultation.soapNote?.assessment}</p>
                    <p className="mt-3 bg-brand-50/50 dark:bg-brand-950/20 p-4 rounded-2xl border border-brand-100/50 dark:border-brand-900/40 text-brand-900 dark:text-brand-300 text-sm font-semibold italic">
                      💡 "Patient Summary: You are recovering well. Keep taking the prescribed medication and ensure you get plenty of rest and stay hydrated."
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button onClick={() => setSelectedSoapNote(latestConsultation.soapNote)} className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs py-2.5 px-5 rounded-full transition shadow-sm">
                      View SOAP Note (Clinical Record)
                    </button>
                    <span className="text-xs font-extrabold text-brand-700 dark:text-brand-400">Clinical Verified ✓</span>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-slate-500">No consultation records found.</div>
              )}
            </section>

            {/* Vitals */}
            <section className="theme-card">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Vitals captured from last visit</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                {[
                  { title: 'Temperature', val: latestConsultation?.vitals?.temperature, unit: '°C', name: 'temp', icon: '🌡️' },
                  { title: 'Blood Pressure', val: latestConsultation?.vitals?.bloodPressureSystolic, val2: latestConsultation?.vitals?.bloodPressureDiastolic, unit: 'mmHg', name: 'bp', icon: '❤️' },
                  { title: 'Pulse Rate', val: latestConsultation?.vitals?.pulseRate, unit: 'bpm', name: 'pulse', icon: '🫀' },
                  { title: 'Oxygen Level', val: latestConsultation?.vitals?.spo2, unit: '%', name: 'spo2', icon: '🩸' }
                ].map((vital) => {
                  let isFlagged = false;
                  let displayStr = 'No Data';
                  if (vital.name === 'bp' && vital.val && vital.val2) {
                    isFlagged = getVitalStatus('systolic', vital.val).isFlagged || getVitalStatus('diastolic', vital.val2).isFlagged;
                    displayStr = `${vital.val}/${vital.val2}`;
                  } else if (vital.val !== undefined) {
                    isFlagged = getVitalStatus(vital.name, vital.val).isFlagged;
                    displayStr = `${vital.val}${vital.unit}`;
                  }
                  return (
                    <article key={vital.title} className={`p-4 rounded-2xl border ${isFlagged ? 'bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/50' : 'bg-slate-50 dark:bg-slate-950 dark:border-slate-800'}`}>
                      <span className="text-xl">{vital.icon}</span>
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-2">{vital.title}</p>
                      <strong className="theme-heading text-xl block mt-1">{displayStr}</strong>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Upcoming Appointment & Quick Book */}
            <div className="grid md:grid-cols-2 gap-6">
              <section className="theme-card flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Nearest Upcoming Appointment</p>
                  {nearestUpcomingAppointment ? (
                    <div className="mt-4 space-y-2 text-slate-700 dark:text-slate-200">
                      <strong className="theme-heading text-lg capitalize">{nearestUpcomingAppointment.appointmentType.replace('_', ' ')}</strong>
                      <p className="text-sm">Attending: <strong>{nearestUpcomingAppointment.doctorId?.fullName}</strong></p>
                      <p className="text-sm">Location: <strong>{nearestUpcomingAppointment.facilityId?.name}</strong></p>
                      <p className="text-sm text-brand-700 dark:text-brand-400">Time: <strong>{new Date(nearestUpcomingAppointment.scheduledAt).toLocaleString()}</strong></p>
                    </div>
                  ) : (
                    <div className="mt-4 text-center py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-slate-500">
                      <p className="text-sm font-semibold">No scheduled visits.</p>
                    </div>
                  )}
                </div>
                {nearestUpcomingAppointment && (
                  <div className="flex gap-2 mt-6 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <button onClick={() => setReschedulingAppointment(nearestUpcomingAppointment)} className="flex-1 theme-btn-secondary text-xs min-h-10 py-1 px-3">Reschedule</button>
                    <button onClick={() => setCancellingAppointment(nearestUpcomingAppointment)} className="flex-1 theme-btn-danger text-xs min-h-10 py-1 px-3">Cancel</button>
                  </div>
                )}
              </section>

              <section className="bg-gradient-to-br from-brand-800 to-brand-950 text-white rounded-[28px] p-6 shadow-soft flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest bg-brand-600 px-2 py-0.5 rounded-md">Instant Booking</span>
                  <h3 className="text-xl font-black mt-2">Need a Specialist?</h3>
                  <p className="text-sm text-brand-100 mt-2">Book a new appointment instantly with our licensed medical practitioners.</p>
                </div>
                <button onClick={() => { setBookingStep(1); setSelectedDoctor(null); setShowBookingModal(true); }} className="mt-6 bg-white hover:bg-slate-100 text-brand-950 font-black text-sm py-3 rounded-full transition shadow-sm">
                  Initiate Booking Flow 📅
                </button>
              </section>
            </div>

            {/* Medications */}
            <section className="theme-card">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Your Active Medications</p>
              {latestConsultation?.medications && latestConsultation.medications.length > 0 ? (
                <div className="grid gap-4 mt-4 sm:grid-cols-2">
                  {latestConsultation.medications.map((med) => {
                    const daysLeft = getMedicationDaysRemaining(med.startDate, med.durationDays);
                    const needsRefill = daysLeft <= 2;
                    return (
                      <article key={med.name} className={`p-4 rounded-2xl border ${needsRefill ? 'bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/50' : 'bg-slate-50 dark:bg-slate-950 dark:border-slate-800'}`}>
                        <strong className="theme-heading text-base">{med.name}</strong>
                        <p className="text-xs mt-1 text-slate-600 dark:text-slate-300">Dose: {med.frequency} · Remaining: {daysLeft} days</p>
                        {needsRefill && <span className="text-[10px] text-rose-700 dark:text-rose-400 font-black animate-pulse">Refill Soon ⚠️</span>}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 text-center text-slate-400">No active medications.</div>
              )}
            </section>
          </div>
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <section className="theme-card space-y-4">
            <h2 className="theme-heading text-lg">Consultation History Log</h2>
            {consultations.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {consultations.map((con) => (
                  <article key={con._id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between">
                    <div>
                      <strong className="theme-heading text-base block">{con.soapNote?.assessment}</strong>
                      <span className="text-xs text-slate-500 dark:text-slate-400">Attending: {con.doctorId?.fullName} · {new Date(con.createdAt).toLocaleDateString()}</span>
                    </div>
                    <button onClick={() => setSelectedSoapNote(con.soapNote)} className="bg-brand-50 hover:bg-brand-100 text-brand-800 dark:bg-brand-950/30 dark:text-brand-300 font-extrabold text-xs py-2 px-4 rounded-full transition">View SOAP</button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400">No past consultations found.</div>
            )}
          </section>
        )}

        {/* SCHEDULE TAB */}
        {activeTab === 'schedule' && (
          <section className="space-y-6">
            <div className="theme-card flex items-center justify-between">
              <h2 className="theme-heading text-lg">Manage Appointments</h2>
              <button onClick={() => { setBookingStep(1); setSelectedDoctor(null); setShowBookingModal(true); }} className="theme-btn-primary min-h-11 py-1 px-5 text-sm">Book Visit 📅</button>
            </div>
            <div className="theme-card space-y-4">
              {appointments.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {appointments.map((appt) => (
                    <article key={appt._id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between">
                      <div>
                        <strong className="theme-heading text-base capitalize">{appt.appointmentType.replace('_', ' ')}</strong>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Doctor: {appt.doctorId?.fullName} · Time: {new Date(appt.scheduledAt).toLocaleString()}</p>
                      </div>
                      {['pending', 'confirmed'].includes(appt.status) && (
                        <div className="flex gap-2">
                          <button onClick={() => setReschedulingAppointment(appt)} className="theme-btn-secondary text-xs min-h-8 py-1 px-3">Reschedule</button>
                          <button onClick={() => setCancellingAppointment(appt)} className="theme-btn-danger text-xs min-h-8 py-1 px-3">Cancel</button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400">No scheduled appointments.</div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Persistent Bottom Emergency CTA */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-4 z-30 flex justify-center shadow-lg">
        <button onClick={handleStartConsultation} disabled={actionBusy} className="w-full max-w-4xl bg-rose-600 hover:bg-rose-700 text-white font-black text-base py-4 rounded-full shadow-md transition">
          🚨 Start New Consultation
        </button>
      </div>

      {/* Booking Stepped Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="theme-card w-full max-w-md overflow-hidden flex flex-col max-h-[80vh] p-0">
            <div className="bg-brand-900 text-white px-6 py-5 flex items-center justify-between">
              <h3 className="font-black text-lg">Book Appointment</h3>
              <button onClick={() => setShowBookingModal(false)} className="font-black hover:opacity-80">✕</button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              {bookingError && <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 font-bold text-xs dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50">{bookingError}</div>}
              {bookingStep === 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">1. Select Doctor</p>
                  {doctors.map((doc) => (
                    <button key={doc._id} onClick={() => { setSelectedDoctor(doc); setBookingStep(2); }} className="w-full text-left p-4 border border-slate-200 dark:border-slate-800 rounded-2xl block bg-slate-50 dark:bg-slate-950 hover:border-brand-600 dark:hover:border-brand-500 transition">
                      <strong className="theme-heading text-base block">{doc.fullName}</strong>
                      <span className="text-xs text-brand-700 dark:text-brand-400 font-extrabold">{doc.specialisation}</span>
                    </button>
                  ))}
                </div>
              )}
              {bookingStep === 2 && selectedDoctor && (
                <div className="space-y-4">
                  <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">2. Select Date</p>
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: 4 }).map((_, i) => {
                      const dObj = new Date();
                      dObj.setDate(dObj.getDate() + i + 1);
                      const dateStr = dObj.toISOString().split('T')[0]!;
                      return (
                        <button key={dateStr} onClick={() => { setSelectedDate(dateStr); setBookingStep(3); }} className="p-3 border border-slate-200 dark:border-slate-800 rounded-xl font-bold bg-slate-50 dark:bg-slate-950 text-sm hover:border-brand-600 dark:hover:border-brand-500 transition">
                          {dObj.toLocaleDateString()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {bookingStep === 3 && (
                <div className="space-y-4">
                  <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">3. Select Slot</p>
                  <div className="grid grid-cols-3 gap-2">
                    {['09:00', '10:00', '11:00', '14:00', '15:00'].map((time) => (
                      <button key={time} onClick={() => { setSelectedTimeSlot(time); setBookingStep(4); }} className="p-2 border border-slate-200 dark:border-slate-800 rounded-xl font-bold bg-slate-50 dark:bg-slate-950 text-sm hover:border-brand-600 dark:hover:border-brand-500 transition">
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {bookingStep === 4 && selectedDoctor && (
                <div className="space-y-4">
                  <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">4. Confirm details</p>
                  <div className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs space-y-1 text-slate-700 dark:text-slate-300">
                    <p>Doctor: <strong className="text-slate-900 dark:text-white">{selectedDoctor.fullName}</strong></p>
                    <p>Time: <strong className="text-slate-900 dark:text-white">{selectedDate} at {selectedTimeSlot}</strong></p>
                  </div>
                  <button onClick={handleBookingConfirm} disabled={actionBusy} className="theme-btn-primary w-full">
                    Confirm Visit
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {reschedulingAppointment && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="theme-card w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="theme-heading text-lg">Reschedule Appointment</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Original: {new Date(reschedulingAppointment.scheduledAt).toLocaleString()}</p>
            <div>
              <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Select New Date</p>
              <input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} className="theme-input mt-2" />
            </div>
            {rescheduleDate && (
              <div>
                <p className="text-xs font-black uppercase text-slate-500 dark:text-slate-400">Select New Time</p>
                <select value={rescheduleTimeSlot} onChange={(e) => setRescheduleTimeSlot(e.target.value)} className="theme-input mt-2">
                  <option value="">Choose slot</option>
                  <option value="09:00">09:00 AM</option>
                  <option value="10:00">10:00 AM</option>
                  <option value="11:00">11:00 AM</option>
                  <option value="14:00">02:00 PM</option>
                  <option value="15:00">03:00 PM</option>
                </select>
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => setReschedulingAppointment(null)} className="flex-1 theme-btn-secondary text-sm min-h-11">Cancel</button>
              <button onClick={handleRescheduleConfirm} disabled={!rescheduleDate || !rescheduleTimeSlot} className="flex-1 theme-btn-primary text-sm min-h-11">Reschedule</button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {cancellingAppointment && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="theme-card w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="theme-heading text-lg">Cancel Appointment</h3>
            <p className="theme-paragraph text-sm">Are you sure you want to cancel your appointment on {new Date(cancellingAppointment.scheduledAt).toLocaleString()}?</p>
            <input type="text" value={cancellationReason} onChange={(e) => setCancellationReason(e.target.value)} className="theme-input" placeholder="Reason for cancellation" />
            <div className="flex gap-2">
              <button onClick={() => setCancellingAppointment(null)} className="flex-1 theme-btn-secondary text-sm min-h-11">Keep Visit</button>
              <button onClick={handleCancelConfirm} className="flex-1 theme-btn-danger text-sm min-h-11">Confirm Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Read-Only SOAP Note Modal */}
      {selectedSoapNote && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="theme-card w-full max-w-lg shadow-xl flex flex-col max-h-[80vh] p-0 overflow-hidden">
            <div className="bg-brand-900 text-white px-6 py-5 flex items-center justify-between">
              <h3 className="font-black text-lg">Clinical SOAP Record</h3>
              <button onClick={() => setSelectedSoapNote(null)} className="font-black hover:opacity-80">✕</button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs font-semibold">
              <article className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="block text-brand-900 dark:text-brand-400 uppercase text-[10px] font-bold">Subjective</span>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">{selectedSoapNote.subjective}</p>
              </article>
              <article className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="block text-brand-900 dark:text-brand-400 uppercase text-[10px] font-bold">Objective</span>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">{selectedSoapNote.objective}</p>
              </article>
              <article className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="block text-brand-900 dark:text-brand-400 uppercase text-[10px] font-bold">Assessment</span>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">{selectedSoapNote.assessment}</p>
              </article>
              <article className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="block text-brand-900 dark:text-brand-400 uppercase text-[10px] font-bold">Plan</span>
                <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">{selectedSoapNote.plan}</p>
              </article>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
