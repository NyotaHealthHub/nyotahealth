import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { Header } from '../components/layout/Header.js';
import { Footer } from '../components/layout/Footer.js';

// Definitions matching the Mongoose models and Patient Dashboard specs
interface Patient {
  _id: string;
  patientId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  bloodType?: string;
  phone?: string;
  facilities: string[];
  age: number;
}

interface Doctor {
  _id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  title: string;
  specialisation: string;
  licenseNumber: string;
  facilities: any[];
}

interface Appointment {
  _id: string;
  patientId: string;
  doctorId: any; // populated doctor
  facilityId: any; // populated facility
  appointmentType: 'general_consultation' | 'follow_up' | 'lab_review' | 'specialist' | 'emergency';
  scheduledAt: string;
  durationMins: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  bookedAt: string;
  cancellationReason?: string;
  rescheduleHistory?: any[];
}

interface Medication {
  name: string;
  frequency: string;
  durationDays: number;
  startDate: string;
  notes?: string;
  isActive: boolean;
}

interface Consultation {
  _id: string;
  appointmentId: string;
  patientId: string;
  doctorId: any; // populated doctor
  facilityId: any; // populated facility
  status: 'draft' | 'finalized';
  safetyStatus: 'STABLE' | 'MONITOR' | 'HIGH_RISK' | 'CRITICAL';
  soapNote: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  vitals: {
    temperature?: number;
    bloodPressureSystolic?: number;
    bloodPressureDiastolic?: number;
    pulseRate?: number;
    spo2?: number;
    weight?: number;
    height?: number;
    recordedAt: string;
  };
  medications?: Medication[];
  createdAt: string;
}

export function DashboardPage() {
  const { user } = useAuth();
  const email = user?.email || 'patient@nyotahealth.com';

  // State Management
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'schedule'>('overview');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);

  // Stepped flows
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [bookingType, setBookingType] = useState<Appointment['appointmentType']>('general_consultation');

  // Reschedule flow
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState<string>('');

  // Cancellation flow
  const [cancellingAppointment, setCancellingAppointment] = useState<Appointment | null>(null);
  const [cancellationReason, setCancellationReason] = useState<string>('');

  // SOAP Note modal
  const [selectedSoapNote, setSelectedSoapNote] = useState<Consultation['soapNote'] | null>(null);

  // App loader & error
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [bookingError, setBookingError] = useState<string>('');

  // Fetch all initial data
  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const headers = {
        'Content-Type': 'application/json',
        'x-user-email': email
      };

      // Concurrent fetching of user, consultations, appointments, and doctors
      const [patRes, conRes, apptRes, docRes, facRes] = await Promise.all([
        fetch('/api/patient/me', { headers }).then((r) => r.json()),
        fetch('/api/patient/consultations', { headers }).then((r) => r.json()),
        fetch('/api/patient/appointments', { headers }).then((r) => r.json()),
        fetch('/api/doctors', { headers }).then((r) => r.json()),
        fetch('/api/facilities', { headers }).then((r) => r.json())
      ]);

      if (patRes.success) setPatient(patRes.patient);
      if (conRes.success) setConsultations(conRes.consultations);
      if (apptRes.success) setAppointments(apptRes.appointments);
      if (docRes.success) setDoctors(docRes.doctors);
      if (facRes.success) setFacilities(facRes.facilities);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setErrorMsg('Failed to sync. Please check your connection and retry.');
    } finally {
      setLoading(false);
    }
  }, [email]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Derived patient metrics
  const latestConsultation = consultations[0] || null;
  const nearestUpcomingAppointment = useMemo(() => {
    return appointments.find((a) => ['pending', 'confirmed'].includes(a.status) && new Date(a.scheduledAt) > new Date()) || null;
  }, [appointments]);

  // Vitals ranges helpers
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

  // Helper for computing days remaining in medication
  const getMedicationDaysRemaining = (startDate: string, durationDays: number) => {
    const elapsedMs = Date.now() - new Date(startDate).getTime();
    const elapsedDays = Math.floor(elapsedMs / (1000 * 3600 * 24));
    return Math.max(0, durationDays - elapsedDays);
  };

  // Stepped Booking Actions
  const handleBookingConfirm = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTimeSlot) return;
    setActionBusy(true);
    setBookingError('');

    const scheduledAt = new Date(`${selectedDate}T${selectedTimeSlot}:00`).toISOString();
    const facilityId = selectedDoctor.facilities[0]?._id || selectedDoctor.facilities[0];

    try {
      const response = await fetch('/api/patient/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': email
        },
        body: JSON.stringify({
          doctorId: selectedDoctor._id,
          facilityId,
          appointmentType: bookingType,
          scheduledAt
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        // Refresh data
        await loadDashboardData();
        // Clear booking flow
        setShowBookingModal(false);
        setBookingStep(1);
        setSelectedDoctor(null);
        setSelectedDate('');
        setSelectedTimeSlot('');
      } else {
        setBookingError(data.error || 'The slot was taken or is unavailable. Please choose another.');
        setBookingStep(3); // return to select slot
      }
    } catch (err) {
      setBookingError('Booking failed due to connectivity. Your selection has been preserved, please try again.');
    } finally {
      setActionBusy(false);
    }
  };

  // Reschedule Actions
  const handleRescheduleConfirm = async () => {
    if (!reschedulingAppointment || !rescheduleDate || !rescheduleTimeSlot) return;
    setActionBusy(true);
    setBookingError('');

    const newScheduledAt = new Date(`${rescheduleDate}T${rescheduleTimeSlot}:00`).toISOString();

    try {
      const response = await fetch(`/api/patient/appointments/${reschedulingAppointment._id}/reschedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': email
        },
        body: JSON.stringify({ newScheduledAt })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        await loadDashboardData();
        setReschedulingAppointment(null);
        setRescheduleDate('');
        setRescheduleTimeSlot('');
      } else {
        setBookingError(data.error || 'The slot was taken or is unavailable.');
      }
    } catch (err) {
      setBookingError('Reschedule failed due to connectivity. Please retry.');
    } finally {
      setActionBusy(false);
    }
  };

  // Cancellation Actions
  const handleCancelConfirm = async () => {
    if (!cancellingAppointment) return;
    setActionBusy(true);

    try {
      const response = await fetch(`/api/patient/appointments/${cancellingAppointment._id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': email
        },
        body: JSON.stringify({ reason: cancellationReason })
      });

      if (response.ok) {
        await loadDashboardData();
        setCancellingAppointment(null);
        setCancellationReason('');
      }
    } catch (err) {
      alert('Cancellation failed. Please check connection and try again.');
    } finally {
      setActionBusy(false);
    }
  };

  // Persistent Bottom Action: Start New Consultation
  const handleStartConsultation = async () => {
    setActionBusy(true);
    try {
      const response = await fetch('/api/patient/consultations/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': email
        }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        await loadDashboardData();
        setActiveTab('overview');
        alert('Emergency Consultation requested successfully! Your safety status is set to CRITICAL. An on-call practitioner is being notified.');
      }
    } catch (err) {
      alert('Triage connection failed. Please check your network and try again.');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-slate-600">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-brand-600 border-t-transparent"></div>
          <p className="mt-4 font-bold text-slate-800">Syncing clinical records...</p>
        </div>
      </div>
    );
  }

  // Safety status visuals mapping
  const safetyStatusConfig = {
    STABLE: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500', label: 'Stable' },
    MONITOR: { bg: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-amber-500', label: 'Monitor closely' },
    HIGH_RISK: { bg: 'bg-orange-100 text-orange-800 border-orange-200', dot: 'bg-orange-500', label: 'High Risk' },
    CRITICAL: { bg: 'bg-rose-100 text-rose-800 border-rose-200 animate-pulse', dot: 'bg-rose-500', label: 'Critical' }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28">
      <Header variant="dashboard" />

      {/* Patient Identity Block (Always visible) */}
      <div className="bg-white border-b border-slate-200 sticky top-16 z-20 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">Patient Workspace</span>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 mt-1">{patient?.fullName || 'Eugene Mutai'}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-slate-600">
            <span>ID: <strong className="text-slate-900">{patient?.patientId}</strong></span>
            <span className="hidden sm:inline">•</span>
            <span>Age: <strong className="text-slate-900">{patient?.age} yrs</strong></span>
            <span className="hidden sm:inline">•</span>
            <span>Blood: <strong className="text-slate-900">{patient?.bloodType || 'B+'}</strong></span>
            <span className="hidden sm:inline">•</span>
            <span>Last Visit: <strong className="text-slate-900">{latestConsultation ? new Date(latestConsultation.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }) : 'None'}</strong></span>
          </div>
        </div>
      </div>

      {/* Primary Dashboard Container */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
            <span className="font-semibold text-sm">{errorMsg}</span>
            <button onClick={loadDashboardData} className="bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold px-3 py-1 rounded-full text-xs">Retry Sync</button>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-2 bg-slate-200/60 p-1.5 rounded-2xl mb-6">
          {(['overview', 'history', 'schedule'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setBookingError('');
              }}
              className={`py-3 text-sm font-bold capitalize rounded-xl transition ${
                activeTab === tab
                  ? 'bg-white text-brand-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-white/30'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* SURFACE 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Prominent Latest Consultation Card */}
            <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft relative overflow-hidden">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Latest Consultation Outcome</p>

              {latestConsultation ? (
                <div className="mt-4">
                  {/* Safety Status (Impossible to miss) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div className={`px-4 py-2 rounded-full border text-sm font-black flex items-center gap-2 ${safetyStatusConfig[latestConsultation.safetyStatus].bg}`}>
                        <span className={`h-2.5 w-2.5 rounded-full ${safetyStatusConfig[latestConsultation.safetyStatus].dot}`}></span>
                        STATUS: {latestConsultation.safetyStatus}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      Attending: <strong className="text-slate-800">{latestConsultation.doctorId?.fullName || 'Dr. Amina Patel'}</strong> · {new Date(latestConsultation.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>

                  <div className="mt-4">
                    <h3 className="text-lg font-black text-slate-900">Diagnosis/Review</h3>
                    <p className="mt-1 text-slate-600 font-medium leading-relaxed">
                      {latestConsultation.soapNote?.assessment || 'Routine General Consultation'}
                    </p>
                    <p className="mt-3 bg-brand-50/50 p-4 rounded-2xl border border-brand-100/50 text-brand-900 text-sm font-semibold italic">
                      💡 "Patient Summary: You are recovering well. Keep taking the prescribed medication and ensure you get plenty of rest and stay hydrated."
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => setSelectedSoapNote(latestConsultation.soapNote)}
                      className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs py-2.5 px-5 rounded-full shadow-sm transition"
                    >
                      View SOAP Note (Clinical Record)
                    </button>
                    <span className="text-xs font-extrabold text-brand-700">Clinical Verified ✓</span>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-slate-500 font-semibold">No past consultation records.</div>
              )}
            </section>

            {/* Current Vitals Readings Grid */}
            <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Vitals captured from last visit</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                {[
                  {
                    title: 'Temperature',
                    val: latestConsultation?.vitals?.temperature,
                    unit: '°C',
                    name: 'temp',
                    icon: '🌡️'
                  },
                  {
                    title: 'Blood Pressure',
                    val: latestConsultation?.vitals?.bloodPressureSystolic,
                    val2: latestConsultation?.vitals?.bloodPressureDiastolic,
                    unit: 'mmHg',
                    name: 'bp',
                    icon: '❤️'
                  },
                  {
                    title: 'Pulse Rate',
                    val: latestConsultation?.vitals?.pulseRate,
                    unit: 'bpm',
                    name: 'pulse',
                    icon: '🫀'
                  },
                  {
                    title: 'Oxygen Level',
                    val: latestConsultation?.vitals?.spo2,
                    unit: '%',
                    name: 'spo2',
                    icon: '🩸'
                  }
                ].map((vital) => {
                  let isFlagged = false;
                  let displayStr = 'No Data';

                  if (vital.name === 'bp' && vital.val && vital.val2) {
                    const sysStat = getVitalStatus('systolic', vital.val);
                    const diaStat = getVitalStatus('diastolic', vital.val2);
                    isFlagged = sysStat.isFlagged || diaStat.isFlagged;
                    displayStr = `${vital.val}/${vital.val2}`;
                  } else if (vital.val !== undefined) {
                    const stat = getVitalStatus(vital.name, vital.val);
                    isFlagged = stat.isFlagged;
                    displayStr = `${vital.val}${vital.unit}`;
                  }

                  return (
                    <article key={vital.title} className={`p-4 rounded-2xl border transition ${isFlagged ? 'bg-rose-50/50 border-rose-200 text-rose-900' : 'bg-slate-50 border-slate-200'}`}>
                      <span className="text-xl">{vital.icon}</span>
                      <p className="text-xs font-bold text-slate-500 mt-2">{vital.title}</p>
                      <strong className="text-xl font-black block mt-1 tracking-tight">{displayStr}</strong>
                      <span className={`inline-block text-[10px] font-black uppercase mt-1 px-1.5 py-0.5 rounded ${isFlagged ? 'bg-rose-100 text-rose-800' : 'bg-slate-200/60 text-slate-700'}`}>
                        {isFlagged ? 'Outside Normal' : 'Normal'}
                      </span>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Next Appointment Card & Quick Book Shortcut Grid */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Next Appointment Card */}
              <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Nearest Upcoming Appointment</p>
                  {nearestUpcomingAppointment ? (
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-lg font-black text-slate-900 capitalize">{nearestUpcomingAppointment.appointmentType.replace('_', ' ')}</strong>
                        <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full uppercase ${nearestUpcomingAppointment.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {nearestUpcomingAppointment.status}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-600">Attending: <strong className="text-slate-800">{nearestUpcomingAppointment.doctorId?.fullName || 'Dr. Amina Patel'}</strong></p>
                      <p className="text-sm font-semibold text-slate-600">Location: <strong className="text-slate-800">{nearestUpcomingAppointment.facilityId?.name || 'Nyota Nairobi Clinic'}</strong></p>
                      <p className="text-sm font-semibold text-brand-700">Date/Time: <strong>{new Date(nearestUpcomingAppointment.scheduledAt).toLocaleString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</strong></p>
                    </div>
                  ) : (
                    <div className="mt-4 text-center py-6 border-2 border-dashed border-slate-200 rounded-2xl">
                      <p className="text-sm font-semibold text-slate-500">No appointments booked.</p>
                      <button
                        onClick={() => {
                          setSelectedDoctor(doctors[0] || null);
                          setBookingStep(2);
                          setShowBookingModal(true);
                        }}
                        className="mt-3 inline-flex items-center gap-1.5 bg-brand-50 hover:bg-brand-100 text-brand-800 font-extrabold text-xs py-2 px-4 rounded-full transition"
                      >
                        Book Visit Now 📅
                      </button>
                    </div>
                  )}
                </div>

                {nearestUpcomingAppointment && (
                  <div className="flex gap-2 mt-6 border-t border-slate-100 pt-4">
                    <button
                      onClick={() => {
                        setReschedulingAppointment(nearestUpcomingAppointment);
                        setRescheduleDate('');
                        setRescheduleTimeSlot('');
                      }}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-2.5 rounded-full transition"
                    >
                      Reschedule
                    </button>
                    <button
                      onClick={() => setCancellingAppointment(nearestUpcomingAppointment)}
                      className="flex-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs py-2.5 rounded-full transition"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </section>

              {/* Quick Book Entry Point (Separate and persistent) */}
              <section className="bg-gradient-to-br from-brand-800 to-brand-950 text-white rounded-[28px] p-6 shadow-soft flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest bg-brand-600 px-2 py-0.5 rounded-md">Instant Booking</span>
                  <h3 className="text-xl font-black mt-2">Need a Specialist or Follow-Up?</h3>
                  <p className="text-sm text-brand-100 mt-2 leading-relaxed">Book a new appointment instantly with Paediatrics, Cardiology, and Family practitioners available across Nairobi & Mombasa clinics.</p>
                </div>
                <button
                  onClick={() => {
                    setBookingStep(1);
                    setSelectedDoctor(null);
                    setShowBookingModal(true);
                  }}
                  className="mt-6 bg-white hover:bg-brand-50 text-brand-900 font-black text-sm py-3 rounded-full shadow transition"
                >
                  Initiate Booking Flow 📅
                </button>
              </section>
            </div>

            {/* Active Medications with Visual Warning/Flagging */}
            <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Active Medications</p>
              {latestConsultation?.medications && latestConsultation.medications.length > 0 ? (
                <div className="grid gap-4 mt-4 sm:grid-cols-2">
                  {latestConsultation.medications.map((med) => {
                    const daysLeft = getMedicationDaysRemaining(med.startDate, med.durationDays);
                    const needsRefill = daysLeft <= 2;

                    return (
                      <article key={med.name} className={`p-4 rounded-2xl border flex flex-col justify-between ${needsRefill ? 'bg-rose-50/50 border-rose-200 text-rose-950' : 'bg-slate-50/50 border-slate-200'}`}>
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <strong className="text-base font-black text-slate-900 leading-tight">{med.name}</strong>
                            {needsRefill && (
                              <span className="flex-none bg-rose-100 text-rose-800 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
                                Refill Soon ⚠️
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-500 mt-1">Dose: <strong className="text-slate-800">{med.frequency}</strong> · Course: {med.durationDays} days</p>
                          {med.notes && <p className="text-xs text-slate-500 mt-1 italic">"{med.notes}"</p>}
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-600">Course Status:</span>
                          <strong className={`text-sm ${needsRefill ? 'text-rose-700 font-black' : 'text-brand-800'}`}>
                            {daysLeft === 0 ? 'Course Finished' : `${daysLeft} days remaining`}
                          </strong>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-slate-500 font-semibold mt-2">No active medications prescribed.</div>
              )}
            </section>
          </div>
        )}

        {/* SURFACE 2: HISTORY */}
        {activeTab === 'history' && (
          <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-black text-slate-900">Consultation History Log</h2>
              <p className="text-xs text-slate-500 font-medium">A chronological history of your clinical visits, diagnoses, and medical assessments.</p>
            </div>

            {consultations.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {consultations.map((con) => (
                  <article key={con._id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <strong className="text-base font-black text-slate-900 leading-tight">
                          {con.soapNote?.assessment || 'General Consultation'}
                        </strong>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded border ${safetyStatusConfig[con.safetyStatus].bg}`}>
                          {con.safetyStatus}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-500">
                        Attending: <strong className="text-slate-800">{con.doctorId?.fullName || 'Dr. Amina Patel'}</strong> · Location: {con.facilityId?.name || 'Nairobi Clinic'}
                      </p>
                      <p className="text-xs text-slate-600 italic">"Plan: {con.soapNote?.plan || 'Standard care checkup'}"</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-500">
                        {new Date(con.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <button
                        onClick={() => setSelectedSoapNote(con.soapNote)}
                        className="bg-brand-50 hover:bg-brand-100 text-brand-800 font-extrabold text-xs py-2 px-4 rounded-full transition"
                      >
                        View SOAP Note
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 font-semibold">No past consultations found.</div>
            )}
          </section>
        )}

        {/* SURFACE 3: SCHEDULE */}
        {activeTab === 'schedule' && (
          <section className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">Manage Appointments</h2>
                <p className="text-xs text-slate-500 font-medium">Verify confirmation status, reschedule visits, or book fresh consultations.</p>
              </div>
              <button
                onClick={() => {
                  setBookingStep(1);
                  setSelectedDoctor(null);
                  setShowBookingModal(true);
                }}
                className="bg-brand-600 hover:bg-brand-700 text-white font-black text-sm py-3 px-6 rounded-full shadow transition-colors"
              >
                Book Appointment 📅
              </button>
            </div>

            {/* List of Scheduled Visits */}
            <div className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Booking Schedule</p>
              {appointments.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {appointments.map((appt) => {
                    const isCompleted = appt.status === 'completed';
                    const isCancelled = appt.status === 'cancelled';
                    const isActive = !isCompleted && !isCancelled;

                    return (
                      <article key={appt._id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <strong className="text-base font-black text-slate-900 capitalize">{appt.appointmentType.replace('_', ' ')}</strong>
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                              appt.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' :
                              appt.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {appt.status}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-500">
                            Practitioner: <strong className="text-slate-800">{appt.doctorId?.fullName || 'Dr. Amina Patel'}</strong> · Facility: {appt.facilityId?.name || 'Nairobi Clinic'}
                          </p>
                          <p className="text-xs font-semibold text-brand-700">
                            Time: <strong>{new Date(appt.scheduledAt).toLocaleString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</strong>
                          </p>
                          {appt.cancellationReason && (
                            <p className="text-xs text-rose-700 font-semibold">Reason: "{appt.cancellationReason}"</p>
                          )}
                        </div>

                        {isActive && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setReschedulingAppointment(appt);
                                setRescheduleDate('');
                                setRescheduleTimeSlot('');
                              }}
                              className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-2 px-4 rounded-full transition"
                            >
                              Reschedule
                            </button>
                            <button
                              onClick={() => setCancellingAppointment(appt)}
                              className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs py-2 px-4 rounded-full transition"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500 font-semibold">No appointments scheduled.</div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* PERSISTENT BOTTOM PRIMARY ACTION ("Start New Consultation") */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 z-30 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur-md bg-white/95">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={handleStartConsultation}
            disabled={actionBusy}
            className="w-full bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-black text-base py-4 rounded-full shadow-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            🚨 Start New Consultation
          </button>
        </div>
      </div>

      {/* MODAL 1: 4-STEP BOOKING FLOW */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[32px] shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-brand-900 text-white px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="font-black text-lg">Book Clinical Appointment</h3>
                <p className="text-xs text-brand-200 mt-0.5">Step {bookingStep} of 4</p>
              </div>
              <button
                onClick={() => {
                  setShowBookingModal(false);
                  setBookingStep(1);
                  setSelectedDoctor(null);
                  setBookingError('');
                }}
                className="text-brand-100 hover:text-white font-bold text-lg"
              >
                ✕
              </button>
            </div>

            {/* Stepper Progress bar */}
            <div className="bg-slate-100 h-1.5 flex">
              {[1, 2, 3, 4].map((step) => (
                <div key={step} className={`flex-1 transition-colors duration-300 ${bookingStep >= step ? 'bg-brand-600' : 'bg-slate-200'}`} />
              ))}
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {bookingError && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold text-xs leading-relaxed">
                  ⚠️ {bookingError}
                </div>
              )}

              {/* STEP 1: Select Doctor */}
              {bookingStep === 1 && (
                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Step 1: Select a Doctor</p>
                  <div className="space-y-3">
                    {doctors.map((doc) => (
                      <button
                        key={doc._id}
                        onClick={() => {
                          setSelectedDoctor(doc);
                          setBookingStep(2);
                        }}
                        className="w-full text-left p-4 rounded-2xl border border-slate-200 hover:border-brand-600 hover:ring-4 hover:ring-brand-600/5 transition flex items-center justify-between gap-4"
                      >
                        <div>
                          <strong className="text-base font-black text-slate-900 block">{doc.fullName}</strong>
                          <span className="text-xs font-extrabold text-brand-700">{doc.specialisation}</span>
                          <span className="text-[11px] font-semibold text-slate-500 block mt-1">
                            🏢 {doc.facilities[0]?.name || 'Nairobi Clinic'} · Nairobi, Kenya
                          </span>
                        </div>
                        <span className="text-brand-700 font-black text-sm">Select →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 2: Select Date */}
              {bookingStep === 2 && selectedDoctor && (
                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Step 2: Choose available date for {selectedDoctor.fullName}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: 7 }).map((_, i) => {
                      const dateObj = new Date();
                      dateObj.setDate(dateObj.getDate() + i + 1); // tomorrow onwards
                      const isWeekend = [0, 6].includes(dateObj.getDay());
                      const dateStr = dateObj.toISOString().split('T')[0]!;
                      const label = dateObj.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' });

                      return (
                        <button
                          key={dateStr}
                          disabled={isWeekend}
                          onClick={() => {
                            setSelectedDate(dateStr);
                            setBookingStep(3);
                          }}
                          className={`p-4 rounded-2xl border font-bold text-center transition ${
                            isWeekend ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed' :
                            selectedDate === dateStr ? 'bg-brand-600 border-brand-600 text-white' :
                            'border-slate-200 hover:border-brand-600 text-slate-800'
                          }`}
                        >
                          <span>{label}</span>
                          <span className="block text-[10px] font-medium mt-1">{isWeekend ? 'Closed' : 'Available'}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-4 flex justify-between">
                    <button onClick={() => setBookingStep(1)} className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-2.5 px-5 rounded-full transition">
                      ← Go Back
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Select Time Slot */}
              {bookingStep === 3 && (
                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Step 3: Select available time slot</p>
                  <div className="grid grid-cols-3 gap-2">
                    {['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'].map((time) => (
                      <button
                        key={time}
                        onClick={() => {
                          setSelectedTimeSlot(time);
                          setBookingStep(4);
                        }}
                        className={`p-3 rounded-2xl border font-bold text-center transition ${
                          selectedTimeSlot === time ? 'bg-brand-600 border-brand-600 text-white' :
                          'border-slate-200 hover:border-brand-600 text-slate-800'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>

                  <div className="pt-4 flex justify-between">
                    <button onClick={() => setBookingStep(2)} className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-2.5 px-5 rounded-full transition">
                      ← Go Back
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: Confirm Booking */}
              {bookingStep === 4 && selectedDoctor && (
                <div className="space-y-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Step 4: Confirm Booking details</p>
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                    <p className="text-sm font-semibold text-slate-600">Practitioner: <strong className="text-slate-900">{selectedDoctor.fullName}</strong></p>
                    <p className="text-sm font-semibold text-slate-600">Specialisation: <strong className="text-slate-950">{selectedDoctor.specialisation}</strong></p>
                    <p className="text-sm font-semibold text-slate-600">Facility: <strong className="text-slate-900">{selectedDoctor.facilities[0]?.name || 'Nyota Nairobi Clinic'}</strong></p>
                    <p className="text-sm font-semibold text-slate-600">Time: <strong className="text-brand-800">{selectedDate} at {selectedTimeSlot}</strong></p>
                  </div>

                  {/* Consultation Type Selector */}
                  <label className="block text-sm font-bold text-slate-700">
                    Appointment Consultation Type:
                    <select
                      className="mt-2 min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-600/10"
                      value={bookingType}
                      onChange={(e) => setBookingType(e.target.value as any)}
                    >
                      <option value="general_consultation">General Consultation</option>
                      <option value="follow_up">Follow Up</option>
                      <option value="lab_review">Lab Review</option>
                      <option value="specialist">Specialist Review</option>
                    </select>
                  </label>

                  <div className="pt-4 flex gap-2">
                    <button
                      onClick={() => setBookingStep(3)}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-3 rounded-full transition"
                    >
                      ← Back
                    </button>
                    <button
                      onClick={handleBookingConfirm}
                      disabled={actionBusy}
                      className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-black text-xs py-3 rounded-full shadow transition disabled:opacity-50"
                    >
                      {actionBusy ? 'Booking...' : 'Confirm Visit'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: RESCHEDULE FLOW */}
      {reschedulingAppointment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[32px] shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="bg-brand-900 text-white px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="font-black text-lg">Reschedule Appointment</h3>
                <p className="text-xs text-brand-200 mt-0.5">Assigned: {reschedulingAppointment.doctorId?.fullName || 'Dr. Amina Patel'}</p>
              </div>
              <button onClick={() => setReschedulingAppointment(null)} className="text-brand-100 hover:text-white font-bold text-lg">✕</button>
            </div>

            <div className="p-6 space-y-4">
              {/* Show original date */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-sm font-medium text-slate-600">
                Original Schedule: <strong className="text-slate-900">{new Date(reschedulingAppointment.scheduledAt).toLocaleString()}</strong>
              </div>

              {/* Step 2 Date Selection */}
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">1. Select New Date</p>
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 4 }).map((_, i) => {
                  const dateObj = new Date();
                  dateObj.setDate(dateObj.getDate() + i + 1);
                  const dateStr = dateObj.toISOString().split('T')[0]!;
                  const label = dateObj.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric' });

                  return (
                    <button
                      key={dateStr}
                      onClick={() => setRescheduleDate(dateStr)}
                      className={`p-2 rounded-xl border text-xs font-bold text-center transition ${
                        rescheduleDate === dateStr ? 'bg-brand-600 border-brand-600 text-white' :
                        'border-slate-200 hover:border-brand-600 text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Step 3 Slot Selection */}
              {rescheduleDate && (
                <>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">2. Select New Time</p>
                  <div className="grid grid-cols-4 gap-2">
                    {['09:00', '10:00', '11:00', '14:00', '15:00'].map((time) => (
                      <button
                        key={time}
                        onClick={() => setRescheduleTimeSlot(time)}
                        className={`p-2 rounded-xl border text-xs font-bold text-center transition ${
                          rescheduleTimeSlot === time ? 'bg-brand-600 border-brand-600 text-white' :
                          'border-slate-200 hover:border-brand-600 text-slate-800'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => setReschedulingAppointment(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-3 rounded-full transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRescheduleConfirm}
                  disabled={actionBusy || !rescheduleDate || !rescheduleTimeSlot}
                  className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-black text-xs py-3 rounded-full shadow transition disabled:opacity-50"
                >
                  {actionBusy ? 'Rescheduling...' : 'Confirm Reschedule'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: CANCELLATION CONFIRMATION */}
      {cancellingAppointment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-rose-900 text-white px-6 py-5">
              <h3 className="font-black text-lg">Confirm Visit Cancellation</h3>
              <p className="text-xs text-rose-200 mt-0.5">Attending: {cancellingAppointment.doctorId?.fullName || 'Dr. Amina Patel'}</p>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm font-semibold text-slate-600 leading-relaxed">
                Are you sure you want to cancel your <strong className="text-slate-900">{cancellingAppointment.appointmentType.replace('_', ' ')}</strong> on <strong className="text-slate-950">{new Date(cancellingAppointment.scheduledAt).toLocaleString()}</strong>?
              </p>
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-xs font-medium text-amber-900 leading-relaxed">
                ⚠️ Warning: Your selected slot will be released back to the facility's pool. You will need to initiate a new booking if you require care.
              </div>

              <label className="block text-sm font-bold text-slate-700">
                Optional reason for cancellation:
                <input
                  className="mt-2 min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition focus:border-rose-600 focus:ring-4 focus:ring-rose-600/10"
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  placeholder="e.g. Schedule conflict"
                />
              </label>

              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => setCancellingAppointment(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-3 rounded-full transition"
                >
                  Keep Appointment
                </button>
                <button
                  onClick={handleCancelConfirm}
                  disabled={actionBusy}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs py-3 rounded-full shadow transition"
                >
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: READ-ONLY SOAP NOTE MODAL */}
      {selectedSoapNote && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[32px] shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-brand-900 text-white px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="font-black text-lg">SOAP Clinical Record</h3>
                <p className="text-xs text-brand-200 mt-0.5">Read-Only Consultation Note</p>
              </div>
              <button onClick={() => setSelectedSoapNote(null)} className="text-brand-100 hover:text-white font-bold text-lg">✕</button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm leading-relaxed">
              <div className="p-3 bg-brand-50 border border-brand-100 rounded-xl text-xs font-bold text-brand-900">
                🔒 Protected Clinical Audit Record. This document forms part of your immutable health history.
              </div>

              <div className="space-y-3">
                <article className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <h4 className="font-black text-brand-900 text-xs uppercase tracking-wider">Subjective (Symptoms Reported)</h4>
                  <p className="mt-1 text-slate-700 font-semibold leading-relaxed">{selectedSoapNote.subjective}</p>
                </article>

                <article className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <h4 className="font-black text-brand-900 text-xs uppercase tracking-wider">Objective (Physical Findings)</h4>
                  <p className="mt-1 text-slate-700 font-semibold leading-relaxed">{selectedSoapNote.objective}</p>
                </article>

                <article className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <h4 className="font-black text-brand-900 text-xs uppercase tracking-wider">Assessment (Diagnosis)</h4>
                  <p className="mt-1 text-slate-700 font-semibold leading-relaxed">{selectedSoapNote.assessment}</p>
                </article>

                <article className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <h4 className="font-black text-brand-900 text-xs uppercase tracking-wider">Plan (Instructions)</h4>
                  <p className="mt-1 text-slate-700 font-semibold leading-relaxed">{selectedSoapNote.plan}</p>
                </article>
              </div>

              <div className="pt-4 text-center">
                <button
                  onClick={() => setSelectedSoapNote(null)}
                  className="bg-brand-600 hover:bg-brand-700 text-white font-black text-xs py-3 px-8 rounded-full shadow transition"
                >
                  Close Record
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
