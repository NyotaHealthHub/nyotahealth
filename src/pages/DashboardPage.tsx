import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { Header as LayoutHeader } from '../components/layout/Header.js';
import { Footer as LayoutFooter } from '../components/layout/Footer.js';
import { useDashboardStore, type Appointment as PatientAppointment, type Doctor as PatientDoctor, type Consultation as PatientConsultation } from '../hooks/useDashboardStore.js';
import { useDoctorStore, type DoctorBooking, type DoctorEncounter, type OverrideLogEvent, type GeospatialAlert } from '../hooks/useDoctorStore.js';

export function DashboardPage() {
  const { user, role } = useAuth();
  
  // Choose dashboard view based on authenticated user role
  const isDoctor = role === 'doctor';

  if (isDoctor) {
    return <DoctorDashboardView />;
  }

  return <PatientDashboardView />;
}

// ==========================================
// 1. DOCTOR DASHBOARD VIEW (FULL IMPLEMENTATION)
// ==========================================
function DoctorDashboardView() {
  const { user } = useAuth();
  const doctorId = 'NPR-20261'; // Persistent practitioner ID in NPR-XXXXX format

  // Zustand Doctor State Store
  const {
    profile,
    bookings,
    encounters,
    analytics,
    billing,
    alerts,
    overrides,
    isOffline,
    syncStatus,
    lastSyncedAt,
    offlineQueue,
    loading,
    errorMsg,
    setOfflineToggle,
    fetchDoctorData,
    acceptBooking,
    declineBooking,
    openEncounter,
    modifyEncounter,
    finaliseEncounter,
    cancelEncounter,
    logOverride
  } = useDoctorStore();

  // Local UI Navigation States
  const [activeTab, setActiveTab] = useState<'queue' | 'analytics' | 'earnings' | 'overrides'>('queue');
  const [activeEncounterId, setActiveEncounterId] = useState<string | null>(null);

  // Accordion state inside active encounter workspace
  const [proposerCollapsed, setProposerCollapsed] = useState(false);
  const [adversaryCollapsed, setAdversaryCollapsed] = useState(false);
  const [mediatorCollapsed, setMediatorCollapsed] = useState(false);

  // Local input states for Active Encounter editing
  const [soapSubjective, setSoapSubjective] = useState('');
  const [soapObjective, setSoapObjective] = useState('');
  const [soapAssessment, setSoapAssessment] = useState('');
  const [soapPlan, setSoapPlan] = useState('');

  // Decline/Cancel Reason Modals
  const [decliningBookingId, setDecliningBookingId] = useState<string | null>(null);
  const [declineReasonText, setDeclineReasonText] = useState('');
  const [cancellingEncounterId, setCancellingEncounterId] = useState<string | null>(null);
  const [cancelReasonText, setCancelReasonText] = useState('');

  // Clinical Override State
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [overrideDecision, setOverrideDecision] = useState('');
  const [overrideRationale, setOverrideRationale] = useState('');

  // Dismissed Alert Banner session-only state
  const [dismissedAlertId, setDismissedAlertId] = useState<string | null>(null);

  // Load Initial Doctor Data
  useEffect(() => {
    fetchDoctorData(doctorId);
  }, [fetchDoctorData, doctorId]);

  // Sync current time in Africa/Nairobi timezone
  const [currentTime, setCurrentTime] = useState('');
  useEffect(() => {
    const updateTime = () => {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Africa/Nairobi',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      };
      setCurrentTime(new Date().toLocaleString('en-KE', options));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Find active encounter object
  const activeEncounter = useMemo(() => {
    return encounters.find((e) => e.encounterId === activeEncounterId) || null;
  }, [encounters, activeEncounterId]);

  // Load SOAP notes into local edit state when active encounter opens
  useEffect(() => {
    if (activeEncounter) {
      setSoapSubjective(activeEncounter.soapNote?.subjective || 'Subjective: Patient presents with persistent headache and elevated shivers.');
      setSoapObjective(activeEncounter.soapNote?.objective || `Objective: Temp: ${activeEncounter.submittedVitals?.temperatureCelsius || 38.9}°C, Pulse: ${activeEncounter.submittedVitals?.pulseRate || 92}bpm, BP: ${activeEncounter.submittedVitals?.bloodPressureSystolic || 122}/${activeEncounter.submittedVitals?.bloodPressureDiastolic || 81}mmHg.`);
      setSoapAssessment(activeEncounter.soapNote?.assessment || 'Assessment: Clinical findings indicative of uncomplicated Plasmodium falciparum Malaria.');
      setSoapPlan(activeEncounter.soapNote?.plan || 'Plan: Initiate Oral Artemether-Lumefantrine course as per KSTG-2025 guidelines. Hydration and rest.');
    }
  }, [activeEncounter]);

  const handleOpenEncounter = async (id: string) => {
    try {
      await openEncounter(doctorId, id);
      setActiveEncounterId(id);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to open encounter workspace.');
    }
  };

  const handleSaveEncounterDraft = async () => {
    if (!activeEncounterId) return;
    try {
      await modifyEncounter(doctorId, activeEncounterId, {
        subjective: soapSubjective,
        objective: soapObjective,
        assessment: soapAssessment,
        plan: soapPlan
      });
      alert('Draft saved successfully!');
    } catch (err) {
      alert('Failed to save draft: ' + (err instanceof Error ? err.message : ''));
    }
  };

  const handleFinaliseEncounter = async () => {
    if (!activeEncounterId) return;
    try {
      // First save the active draft
      await modifyEncounter(doctorId, activeEncounterId, {
        subjective: soapSubjective,
        objective: soapObjective,
        assessment: soapAssessment,
        plan: soapPlan
      });
      // Then finalized and lock it
      await finaliseEncounter(doctorId, activeEncounterId);
      setActiveEncounterId(null);
      alert('Encounter finalized and sealed permanently. Billing entry recorded.');
    } catch (err) {
      alert('Failed to finalise: ' + (err instanceof Error ? err.message : ''));
    }
  };

  const handleLogOverrideEvent = async () => {
    if (!activeEncounterId || !overrideDecision || !overrideRationale) {
      alert('Specify what you chose and provide a detailed clinical rationale.');
      return;
    }

    try {
      await logOverride(doctorId, {
        encounterId: activeEncounterId,
        aiRecommendation: activeEncounter?.auditSummary?.mediatorFinding || 'Standard Artemether-Lumefantrine treatment pathway',
        kstgReference: activeEncounter?.auditSummary?.kstgLandmark || 'KSTG-2025 Malaria Section 2.1 Page 44',
        doctorDecision: overrideDecision,
        rationale: overrideRationale,
        safetyStatusAtOverride: activeEncounter?.safetyStatus || 'STABLE'
      });

      // Automatically modify encounter status to reflect the override
      await modifyEncounter(doctorId, activeEncounterId, {
        subjective: soapSubjective,
        objective: soapObjective,
        assessment: soapAssessment,
        plan: overrideDecision,
        hasOverride: true
      });

      setShowOverrideForm(false);
      setOverrideDecision('');
      setOverrideRationale('');
      alert('Clinical Override logged in audit records.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Override failed.');
    }
  };

  // Vitals Status Indicator
  const getVitalHighlight = (val: number, name: string) => {
    if (name === 'temp' && (val < 36.1 || val > 37.2)) return 'bg-rose-50 text-rose-800 border-rose-200';
    if (name === 'systolic' && (val < 90 || val > 120)) return 'bg-rose-50 text-rose-800 border-rose-200';
    if (name === 'pulse' && (val < 60 || val > 100)) return 'bg-rose-50 text-rose-800 border-rose-200';
    return 'bg-slate-50 border-slate-200';
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-20">
      <LayoutHeader variant="auth" />

      {/* 8. Geospatial epidemiological Alert Banner */}
      {alerts.map((alert) => {
        if (alert.alertId === dismissedAlertId) return null;
        return (
          <div key={alert.alertId} className="bg-amber-500 text-white px-4 py-3 flex items-center justify-between shadow">
            <div className="flex items-center gap-2 text-sm font-black">
              <span>🚨 GEOSPATIAL WARNING:</span>
              <span className="bg-amber-600 px-2 py-0.5 rounded uppercase tracking-wider">{alert.condition}</span>
              <span>active in {alert.county} · {alert.subCounty} sub-county. Trend is currently: <strong className="uppercase">{alert.caseTrend}</strong> ({alert.caseCount} active cases monitored).</span>
            </div>
            <button onClick={() => setDismissedAlertId(alert.alertId)} className="text-white hover:text-amber-100 font-bold text-sm">✕ Dismiss</button>
          </div>
        );
      })}

      {/* 1. Header block */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-16 z-20 shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="bg-brand-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded uppercase tracking-widest">Medical Clinician Dashboard</span>
              <span className={`text-[10px] font-black px-2.5 py-0.5 rounded uppercase ${profile?.verificationStatus === 'verified' ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                {profile?.verificationStatus === 'verified' ? 'Verified Practitioner' : 'Verification Pending'}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">{profile?.fullName || 'Dr. Amina Patel'}</h1>
            <p className="text-xs text-slate-400 font-semibold">
              Persistent ID: <strong className="text-slate-200">{profile?.persistentId || 'NPR-20261'}</strong> · License No: <strong className="text-slate-200">{profile?.licenceNumber || 'KMPDC-A123'}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs md:text-sm font-semibold text-slate-300">
            <div>
              Facility: <strong className="text-white">{profile?.facility || 'Nyota Nairobi Clinic'}</strong> · {profile?.county || 'Nairobi'}, KE
            </div>
            <div className="bg-slate-800 px-3 py-1.5 rounded-lg text-brand-400">
               Nairobi Time: <strong>{currentTime}</strong>
            </div>

            {/* Sync Behavior Offline toggle */}
            <label className="flex items-center gap-2 cursor-pointer bg-slate-800/80 px-3 py-1.5 rounded-lg">
              <input
                type="checkbox"
                checked={isOffline}
                onChange={(e) => setOfflineToggle(e.target.checked)}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              <span className="text-xs font-bold text-white">Go Offline</span>
            </label>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 font-bold text-sm">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Tab switcher */}
        <div className="grid grid-cols-4 gap-2 bg-slate-200 p-1 rounded-2xl mb-6">
          {(['queue', 'analytics', 'earnings', 'overrides'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setActiveEncounterId(null);
              }}
              className={`py-3 text-xs md:text-sm font-black uppercase tracking-wider rounded-xl transition ${
                activeTab === tab
                  ? 'bg-slate-900 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab === 'queue' ? 'Queue & Workspace' : tab}
            </button>
          ))}
        </div>

        {/* TAB 1: QUEUE & WORKSPACE */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            {!activeEncounterId ? (
              <div className="grid lg:grid-cols-3 gap-6">
                {/* 2. Booking Requests Panel */}
                <section className="lg:col-span-1 bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h2 className="text-base font-black uppercase text-slate-800">Booking Requests</h2>
                    <p className="text-xs text-slate-500 font-medium">Verify pending bookings and returning patient status.</p>
                  </div>

                  {bookings.length > 0 ? (
                    <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                      {bookings.map((booking) => (
                        <article key={booking._id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50 space-y-2">
                          <div className="flex items-center justify-between">
                            <strong className="text-xs font-black text-slate-800 bg-slate-200 px-2 py-0.5 rounded tracking-wide">{booking.patientToken}</strong>
                            {booking.isReturningPatient && (
                              <span className="bg-brand-50 text-brand-800 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                                Returning Patient
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-medium text-slate-600 leading-relaxed italic">"Complaint: {booking.chiefComplaint}"</p>
                          <p className="text-xs text-brand-800 font-bold">
                            Date: {new Date(booking.scheduledFor).toLocaleString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                          </p>
                          <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60">
                            <button
                              onClick={() => acceptBooking(doctorId, booking._id)}
                              className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2 rounded-full transition"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => {
                                setDecliningBookingId(booking._id);
                                setDeclineReasonText('');
                              }}
                              className="flex-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs py-2 rounded-full transition"
                            >
                              Decline
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-slate-400 text-xs font-semibold">No pending booking requests.</div>
                  )}
                </section>

                {/* 3. Encounter Queue */}
                <section className="lg:col-span-2 bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h2 className="text-base font-black uppercase text-slate-800">Today's Encounter Queue</h2>
                    <p className="text-xs text-slate-500 font-medium">Chronological consultation list of today's accepted encounters.</p>
                  </div>

                  {encounters.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {encounters.map((appt) => {
                        const statusColors = {
                          awaiting: 'bg-slate-100 text-slate-800 border-slate-200',
                          in_progress: 'bg-brand-50 text-brand-800 border-brand-200',
                          finalised: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                          cancelled: 'bg-rose-50 text-rose-800 border-rose-200'
                        };

                        const safetyStatusColor = appt.safetyStatus ? {
                          STABLE: 'bg-emerald-100 text-emerald-900',
                          MONITOR: 'bg-amber-100 text-amber-900',
                          HIGH_RISK: 'bg-orange-100 text-orange-900',
                          CRITICAL: 'bg-rose-100 text-rose-900'
                        }[appt.safetyStatus] : '';

                        return (
                          <article key={appt._id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-sm font-black text-slate-900">{appt.patientToken}</strong>
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${statusColors[appt.status]}`}>
                                  {appt.status.replace('_', ' ')}
                                </span>
                                {appt.safetyStatus && (
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${safetyStatusColor}`}>
                                    {appt.safetyStatus}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 font-semibold leading-relaxed">
                                Chief Complaint: <strong className="text-slate-800">"{appt.chiefComplaint || 'No Complaint'}"</strong>
                              </p>
                              {appt.submittedVitals && (
                                <p className="text-[11px] text-slate-500 font-medium">
                                  Vitals: Temp: {appt.submittedVitals.temperatureCelsius || '--'}°C · BP: {appt.submittedVitals.bloodPressureSystolic || '--'}/{appt.submittedVitals.bloodPressureDiastolic || '--'} mmHg · Pulse: {appt.submittedVitals.pulseRate || '--'} bpm
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {['awaiting', 'in_progress'].includes(appt.status) && (
                                <>
                                  <button
                                    onClick={() => handleOpenEncounter(appt.encounterId)}
                                    className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs py-2 px-5 rounded-full transition shadow-sm"
                                  >
                                    Open Workspace
                                  </button>
                                  <button
                                    onClick={() => setCancellingEncounterId(appt.encounterId)}
                                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs py-2 px-4 rounded-full transition"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                              {appt.status === 'finalised' && (
                                <span className="text-xs font-black text-emerald-700 flex items-center gap-1">Sealed & Locked ✓</span>
                              )}
                              {appt.status === 'cancelled' && (
                                <span className="text-xs font-bold text-rose-600">Cancelled Encounter</span>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-16 text-slate-400 text-sm font-semibold">No encounters scheduled for today.</div>
                  )}
                </section>
              </div>
            ) : (
              /* 4. Encounter Workspace (Visible when open is clicked) */
              <div className="space-y-6">
                <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="bg-brand-50 text-brand-800 text-[10px] font-black px-2.5 py-0.5 rounded uppercase tracking-widest">Active Encounter Workspace</span>
                    <h2 className="text-xl font-black text-slate-900 mt-1">Patient Encounter: {activeEncounter?.patientToken}</h2>
                    <p className="text-xs text-slate-500 font-semibold">Reference: {activeEncounter?.encounterId} · Booking Ref: {activeEncounter?.bookingRef}</p>
                  </div>
                  <button
                    onClick={() => setActiveEncounterId(null)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs py-2.5 px-6 rounded-full transition"
                  >
                    ← Close Workspace
                  </button>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                  {/* Left Column: Patient Submission and SOAP */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Read-Only Patient Submission Panel */}
                    <article className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
                      <h3 className="text-sm font-black uppercase text-slate-800 border-b border-slate-100 pb-2">Patient Submission</h3>
                      
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-slate-600">Chief Complaint: <strong className="text-slate-900">"{activeEncounter?.chiefComplaint}"</strong></p>
                        {activeEncounter?.submittedVitals && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                            <div className={`p-3 rounded-xl border text-center ${getVitalHighlight(activeEncounter.submittedVitals.temperatureCelsius || 0, 'temp')}`}>
                              <span className="block text-[10px] font-bold text-slate-500 uppercase">Temperature</span>
                              <strong className="text-base font-black block mt-0.5">{activeEncounter.submittedVitals.temperatureCelsius}°C</strong>
                            </div>
                            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center">
                              <span className="block text-[10px] font-bold text-slate-500 uppercase">Blood Pressure</span>
                              <strong className="text-base font-black block mt-0.5">
                                {activeEncounter.submittedVitals.bloodPressureSystolic}/{activeEncounter.submittedVitals.bloodPressureDiastolic}
                              </strong>
                            </div>
                            <div className={`p-3 rounded-xl border text-center ${getVitalHighlight(activeEncounter.submittedVitals.pulseRate || 0, 'pulse')}`}>
                              <span className="block text-[10px] font-bold text-slate-500 uppercase">Pulse Rate</span>
                              <strong className="text-base font-black block mt-0.5">{activeEncounter.submittedVitals.pulseRate} bpm</strong>
                            </div>
                            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center">
                              <span className="block text-[10px] font-bold text-slate-500 uppercase">Weight</span>
                              <strong className="text-base font-black block mt-0.5">{activeEncounter.submittedVitals.weightKg} kg</strong>
                            </div>
                          </div>
                        )}
                        {activeEncounter?.patientNotes && (
                          <p className="text-xs font-semibold text-slate-500 pt-1">Patient notes: <span className="text-slate-800 italic">"{activeEncounter.patientNotes}"</span></p>
                        )}
                      </div>
                    </article>

                    {/* SOAP Note Panel */}
                    <section className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <h3 className="text-sm font-black uppercase text-slate-800">SOAP Note Editor</h3>
                        {activeEncounter?.soapNote?.editedByDoctor && (
                          <span className="text-[10px] bg-slate-100 text-slate-700 font-extrabold px-2.5 py-1 rounded-full uppercase">Edited by Doctor</span>
                        )}
                      </div>

                      <div className="grid gap-4">
                        <label className="block text-xs font-black uppercase tracking-wider text-brand-900">
                          Subjective
                          <textarea
                            className="mt-1.5 w-full min-h-16 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 outline-none transition focus:border-brand-600"
                            value={soapSubjective}
                            onChange={(e) => setSoapSubjective(e.target.value)}
                          />
                        </label>
                        <label className="block text-xs font-black uppercase tracking-wider text-brand-900">
                          Objective
                          <textarea
                            className="mt-1.5 w-full min-h-16 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 outline-none transition focus:border-brand-600"
                            value={soapObjective}
                            onChange={(e) => setSoapObjective(e.target.value)}
                          />
                        </label>
                        <label className="block text-xs font-black uppercase tracking-wider text-brand-900">
                          Assessment (Diagnosis)
                          <textarea
                            className="mt-1.5 w-full min-h-16 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 outline-none transition focus:border-brand-600"
                            value={soapAssessment}
                            onChange={(e) => setSoapAssessment(e.target.value)}
                          />
                        </label>
                        <label className="block text-xs font-black uppercase tracking-wider text-brand-900">
                          Plan (Instructions)
                          <textarea
                            className="mt-1.5 w-full min-h-16 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 outline-none transition focus:border-brand-600"
                            value={soapPlan}
                            onChange={(e) => setSoapPlan(e.target.value)}
                          />
                        </label>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <button
                          onClick={handleSaveEncounterDraft}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs py-2.5 px-6 rounded-full transition"
                        >
                          Modify / Save Draft
                        </button>
                        <button
                          onClick={handleFinaliseEncounter}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 px-8 rounded-full shadow transition"
                        >
                          Finalise & Seal Lock permanent ✓
                        </button>
                      </div>
                    </section>
                  </div>

                  {/* Right Column: Triple Agent Audit, Geospatial Alerts, Override Form */}
                  <div className="space-y-6">
                    {/* Triple-Agent Audit Panel */}
                    <section className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
                      <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                        <h3 className="text-sm font-black uppercase text-slate-800">KSTG-2025 Audit</h3>
                        <span className="text-xs bg-slate-100 px-2 py-0.5 rounded font-bold text-slate-600">Triple-Agent</span>
                      </div>

                      {/* Card 1: Proposer */}
                      <article className="border border-slate-100 rounded-xl overflow-hidden">
                        <button
                          onClick={() => setProposerCollapsed(!proposerCollapsed)}
                          className="w-full bg-slate-50/50 px-4 py-3 flex items-center justify-between text-left border-b border-slate-100"
                        >
                          <strong className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                            🧠 1. Proposer Agent
                          </strong>
                          <span className="text-xs text-slate-400">{proposerCollapsed ? '＋' : '－'}</span>
                        </button>
                        {!proposerCollapsed && (
                          <div className="p-4 space-y-2 text-xs">
                            <p className="font-semibold text-slate-800 leading-relaxed">
                              Proposed: <strong className="text-slate-950">Malaria Diagnosis</strong>
                            </p>
                            <p className="text-slate-600 leading-relaxed">Suggested: Oral AL treatment (Artemether 20mg / Lumefantrine 120mg), 4 tablets per dose, b.i.d. for 3 days.</p>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 font-bold">
                              <span className="text-emerald-700">Confidence: 98%</span>
                              <span className="text-brand-700">KSTG-2025 Sec 2.1 P.44</span>
                            </div>
                          </div>
                        )}
                      </article>

                      {/* Card 2: Adversary */}
                      <article className="border border-slate-100 rounded-xl overflow-hidden">
                        <button
                          onClick={() => setAdversaryCollapsed(!adversaryCollapsed)}
                          className="w-full bg-slate-50/50 px-4 py-3 flex items-center justify-between text-left border-b border-slate-100"
                        >
                          <strong className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                            🕵️ 2. Adversary Agent
                          </strong>
                          <span className="text-xs text-slate-400">{adversaryCollapsed ? '＋' : '－'}</span>
                        </button>
                        {!adversaryCollapsed && (
                          <div className="p-4 space-y-2 text-xs">
                            <p className="font-semibold text-rose-800 leading-relaxed">
                              Red Flags Raised: <span className="font-bold">No Malaria Rapid Diagnostic Test (mRDT) or Microscopy has been uploaded.</span>
                            </p>
                            <p className="text-slate-600 leading-relaxed">Reasoning gap: Prescribing AL solely based on high temperature is ungrounded without a parasite confirmation, as dengue or typhoid mimic these symptoms.</p>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 font-bold">
                              <span className="text-rose-700">Audit Alert: High Risk</span>
                              <span className="text-brand-700">KSTG-2025 Sec 2.1.2 P.45</span>
                            </div>
                          </div>
                        )}
                      </article>

                      {/* Card 3: Socratic Mediator */}
                      <article className="border border-slate-100 rounded-xl overflow-hidden">
                        <button
                          onClick={() => setMediatorCollapsed(!mediatorCollapsed)}
                          className="w-full bg-slate-50/50 px-4 py-3 flex items-center justify-between text-left border-b border-slate-100"
                        >
                          <strong className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                            ⚖️ 3. Socratic Mediator
                          </strong>
                          <span className="text-xs text-slate-400">{mediatorCollapsed ? '＋' : '－'}</span>
                        </button>
                        {!mediatorCollapsed && (
                          <div className="p-4 space-y-2 text-xs">
                            <p className="font-semibold text-amber-800 leading-relaxed">
                              Mediated Safety Status: <strong className="text-amber-950 uppercase">MONITOR</strong>
                            </p>
                            <p className="text-slate-600 leading-relaxed">Conclusion: Conduct mRDT immediately. Keep patient under close monitoring for vomiting and sign of malaria-associated dehydration.</p>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 font-bold">
                              <span className="text-amber-700">Confidence: 91%</span>
                              <span className="text-brand-700">KSTG-2025 Sec 2.2 P.46</span>
                            </div>
                          </div>
                        )}
                      </article>

                      {/* Clinical Override Trigger Button */}
                      {!activeEncounter?.hasOverride && (
                        <div className="pt-2">
                          <button
                            onClick={() => setShowOverrideForm(true)}
                            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-black text-xs py-3 rounded-full shadow transition"
                          >
                            ⚠️ Initiate Clinical Override
                          </button>
                        </div>
                      )}
                    </section>

                    {/* Active Override Form if triggered */}
                    {showOverrideForm && (
                      <section className="bg-amber-50 border border-amber-200 rounded-[24px] p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <strong className="text-xs font-black uppercase text-amber-800">Log Guideline Deviation</strong>
                          <button onClick={() => setShowOverrideForm(false)} className="text-amber-800 font-bold text-xs">✕ Cancel</button>
                        </div>

                        <div className="space-y-3 text-xs">
                          <label className="block font-bold text-slate-700">
                            Your Clinical Decision / Treatment Plan:
                            <input
                              className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-semibold text-slate-800 outline-none"
                              value={overrideDecision}
                              onChange={(e) => setOverrideDecision(e.target.value)}
                              placeholder="e.g. Prescribe AL anyway as patient lives in endemic zone"
                            />
                          </label>

                          <label className="block font-bold text-slate-700">
                            Mandatory Justification / Rationale:
                            <textarea
                              className="mt-1.5 w-full min-h-16 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 outline-none"
                              value={overrideRationale}
                              onChange={(e) => setOverrideRationale(e.target.value)}
                              placeholder="Describe your reasoning (minimum 10 chars)..."
                            />
                          </label>

                          <button
                            onClick={handleLogOverrideEvent}
                            className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-2 rounded-full shadow transition"
                          >
                            Save Override Audit Event
                          </button>
                        </div>
                      </section>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PERFORMANCE ANALYTICS */}
        {activeTab === 'analytics' && (
          <section className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
              <h2 className="text-base font-black uppercase text-slate-800 border-b border-slate-100 pb-2">Clinician Performance Analytics</h2>

              {/* Stats Block */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <article className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-xs font-bold text-slate-500 uppercase">Finalised Encounters</span>
                  <strong className="text-2xl font-black block mt-1">{analytics?.latest?.finalisedEncounters || 120}</strong>
                </article>
                <article className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-xs font-bold text-slate-500 uppercase">KSTG Adherence Rate</span>
                  <strong className="text-2xl font-black block mt-1 text-emerald-700">
                    {analytics?.latest?.kstgAdherenceRate ? `${Math.round(analytics.latest.kstgAdherenceRate * 100)}%` : '94%'}
                  </strong>
                </article>
                <article className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-xs font-bold text-slate-500 uppercase">Overrides Logged</span>
                  <strong className="text-2xl font-black block mt-1 text-amber-700">{analytics?.latest?.overrideCount || 7}</strong>
                </article>
                <article className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-xs font-bold text-slate-500 uppercase">Avg Duration</span>
                  <strong className="text-2xl font-black block mt-1">{analytics?.latest?.averageEncounterDurationMins || 14.2} mins</strong>
                </article>
              </div>
            </div>

            {/* Custom SVG Performance Charts */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Chart 1: Trend over last 30 days */}
              <article className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-black uppercase text-slate-800">30-Day Volume & Adherence</h3>
                <div className="h-48 flex items-end justify-between border-b border-l border-slate-200 p-2 pt-6">
                  {/* Mock SVG Line/Area representation using SVG path directly */}
                  <svg className="w-full h-full" viewBox="0 0 300 100" preserveAspectRatio="none">
                    <path
                      d="M0,80 Q50,40 100,60 T200,30 T300,50"
                      fill="none"
                      stroke="#0f7c7f"
                      strokeWidth="3"
                    />
                    <path
                      d="M0,80 Q50,40 100,60 T200,30 T300,50 L300,100 L0,100 Z"
                      fill="rgba(15, 124, 127, 0.08)"
                    />
                  </svg>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold px-2">
                  <span>May 1</span>
                  <span>May 15</span>
                  <span>Today</span>
                </div>
              </article>

              {/* Chart 2: Top presenting conditions */}
              <article className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-black uppercase text-slate-800">Top 5 Conditions</h3>
                <div className="space-y-3">
                  {[
                    { condition: 'Malaria', count: 42, max: 42, color: 'bg-brand-600' },
                    { condition: 'Upper RTI', count: 31, max: 42, color: 'bg-brand-500' },
                    { condition: 'Hypertension', count: 18, max: 42, color: 'bg-amber-500' },
                    { condition: 'Pneumonia', count: 12, max: 42, color: 'bg-rose-500' },
                    { condition: 'Diabetes', count: 7, max: 42, color: 'bg-slate-400' }
                  ].map((item) => (
                    <div key={item.condition} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>{item.condition}</span>
                        <span>{item.count} cases</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color}`} style={{ width: `${(item.count / item.max) * 100}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </section>
        )}

        {/* TAB 3: EARNINGS & BILLING */}
        {activeTab === 'earnings' && (
          <section className="space-y-6">
            {/* Earnings strip summary */}
            <div className="bg-slate-900 text-white border border-slate-800 rounded-[24px] p-6 shadow flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-black tracking-widest text-slate-400">Practitioner Compensation</span>
                <h2 className="text-2xl font-black">Billing & Earnings Summary</h2>
              </div>
              <div className="grid grid-cols-3 gap-6 text-center">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 font-bold block">This Month</span>
                  <strong className="text-xl font-black block mt-1 text-brand-400">KES {billing?.summary?.totalEarnedThisMonth?.toLocaleString() || '120,000'}</strong>
                </div>
                <div className="border-x border-slate-800 px-6">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block">Pending</span>
                  <strong className="text-xl font-black block mt-1 text-amber-400">KES {billing?.summary?.totalPending?.toLocaleString() || '10,000'}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 font-bold block">All Time</span>
                  <strong className="text-xl font-black block mt-1">KES {billing?.summary?.totalEarnedAllTime?.toLocaleString() || '1,200,000'}</strong>
                </div>
              </div>
            </div>

            {/* Billing entries table list */}
            <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-black uppercase text-slate-800">Billing Log</h3>
                {/* Export button rendered but disabled at launch with a tooltip */}
                <div className="relative group">
                  <button
                    disabled
                    className="bg-slate-100 text-slate-400 font-extrabold text-xs py-2 px-4 rounded-full cursor-not-allowed"
                  >
                    Export Billing Statement 📁
                  </button>
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-44 bg-slate-950 text-white text-[10px] font-bold p-2 rounded text-center opacity-0 group-hover:opacity-100 transition duration-300 pointer-events-none shadow-md z-40">
                    Export available upon KMPDC financial year audit verification.
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {(billing?.entries || []).map((bill: any) => (
                  <article key={bill._id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between text-xs font-semibold">
                    <div className="space-y-1">
                      <strong className="text-slate-900 block font-black">Encounter Ref: {bill.encounterId}</strong>
                      <span className="text-slate-500">Service: Consultation Fee · Token: {bill.patientToken}</span>
                      <span className="block text-[11px] text-slate-400">Date: {new Date(bill.serviceDate).toLocaleDateString('en-KE')}</span>
                    </div>

                    <div className="text-right space-y-1">
                      <strong className="text-sm font-black text-slate-900">{bill.currency} {bill.amountDue.toLocaleString()}</strong>
                      <span className={`block text-[10px] uppercase font-black ${bill.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {bill.paymentStatus}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: PRIVATE OVERRIDES LOG */}
        {activeTab === 'overrides' && (
          <section className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-base font-black uppercase text-slate-800">Practitioner Guidelines Override Log</h2>
              <p className="text-xs text-slate-500 font-medium"> chronological log of guidelines overrides registered for clinical audits. This panel is strictly private.</p>
            </div>

            {overrides.length > 0 ? (
              <div className="divide-y divide-slate-100 space-y-4">
                {overrides.map((ov, index) => (
                  <article key={index} className="py-4 first:pt-0 last:pb-0 space-y-2 text-xs font-semibold text-slate-600">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <span className="text-slate-900 font-black">Encounter: {ov.encounterId}</span>
                      <span className="text-slate-400">{new Date(ov.timestamp).toLocaleString('en-KE')}</span>
                    </div>
                    <p className="text-rose-800">
                      AI recommended: <span className="font-semibold italic">"{ov.aiRecommendation}"</span> (<strong className="text-slate-900">{ov.kstgReference}</strong>)
                    </p>
                    <p className="text-brand-900">
                      Practitioner chose: <span className="font-black italic">"{ov.doctorDecision}"</span>
                    </p>
                    <p className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800 italic">
                      💡 "Justification: {ov.rationale}"
                    </p>
                    <span className="inline-block text-[10px] uppercase font-black bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                      Safety status: {ov.safetyStatusAtOverride}
                    </span>
                  </article>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-sm font-semibold">No override events logged.</div>
            )}
          </section>
        )}
      </main>

      {/* 9. Offline & Sync Status Indicator Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-slate-900 text-white border-t border-slate-800 px-4 py-3.5 z-30 shadow-lg flex items-center justify-between text-xs md:text-sm">
        <div className="flex items-center gap-2.5 font-bold">
          <span className={`inline-block h-3 w-3 rounded-full ${
            syncStatus === 'Synced' ? 'bg-emerald-500' :
            syncStatus === 'Syncing' ? 'bg-brand-500 animate-ping' :
            syncStatus === 'Offline' ? 'bg-slate-500' : 'bg-rose-500'
          }`} />
          <span>Status: <strong className="uppercase">{syncStatus}</strong></span>
          {syncStatus === 'Offline' && offlineQueue.length > 0 && (
            <span className="bg-brand-600 px-2 py-0.5 rounded text-[11px] font-black">{offlineQueue.length} Unsynced Operation(s) queued</span>
          )}
        </div>
        <div className="text-xs text-slate-400 font-semibold">
          Last Successful Sync: <strong className="text-slate-200">{lastSyncedAt}</strong>
        </div>
      </footer>

      {/* MODAL 1: Decline Booking with Reason */}
      {decliningBookingId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[28px] border border-slate-200 overflow-hidden shadow-2xl">
            <div className="bg-rose-900 text-white px-5 py-4">
              <h3 className="font-black text-sm uppercase">Decline Booking Request</h3>
            </div>
            <div className="p-5 space-y-4 text-xs font-semibold">
              <label className="block font-bold text-slate-700">
                Optional reason for declining:
                <textarea
                  className="mt-2 w-full min-h-16 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 outline-none"
                  value={declineReasonText}
                  onChange={(e) => setDeclineReasonText(e.target.value)}
                  placeholder="e.g. Schedule conflicts"
                />
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setDecliningBookingId(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 rounded-full"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    await declineBooking(doctorId, decliningBookingId, declineReasonText);
                    setDecliningBookingId(null);
                  }}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-full shadow"
                >
                  Decline Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Cancel Encounter with Reason */}
      {cancellingEncounterId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[28px] border border-slate-200 overflow-hidden shadow-2xl">
            <div className="bg-rose-900 text-white px-5 py-4">
              <h3 className="font-black text-sm uppercase">Cancel Encounter</h3>
            </div>
            <div className="p-5 space-y-4 text-xs font-semibold">
              <label className="block font-bold text-slate-700">
                Specify cancellation reason (Required):
                <textarea
                  className="mt-2 w-full min-h-16 rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 outline-none"
                  value={cancelReasonText}
                  onChange={(e) => setCancelReasonText(e.target.value)}
                  placeholder="Justification for encounter cancellation..."
                />
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setCancellingEncounterId(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 rounded-full"
                >
                  Keep Encounter
                </button>
                <button
                  onClick={async () => {
                    if (!cancelReasonText.trim()) {
                      alert('A cancellation reason is required.');
                      return;
                    }
                    await cancelEncounter(doctorId, cancellingEncounterId, cancelReasonText);
                    setCancellingEncounterId(null);
                  }}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-full shadow"
                >
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 2. PATIENT DASHBOARD VIEW (PRESERVED WORK)
// ==========================================
function PatientDashboardView() {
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
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28">
      <LayoutHeader variant="dashboard" />

      {/* Patient Identity Block */}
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

      <main className="max-w-4xl mx-auto px-4 py-6">
        {syncError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
            <span className="font-semibold text-sm">{syncError}</span>
            <button onClick={() => fetchData(email)} className="bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold px-3 py-1 rounded-full text-xs">Retry Sync</button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 bg-slate-200/60 p-1.5 rounded-2xl mb-6">
          {(['overview', 'history', 'schedule'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setBookingError('');
              }}
              className={`py-3 text-sm font-bold capitalize rounded-xl transition ${
                activeTab === tab ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft relative overflow-hidden">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Latest Consultation Outcome</p>
              {latestConsultation ? (
                <div className="mt-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div className={`px-4 py-2 rounded-full border text-sm font-black flex items-center gap-2 ${safetyStatusConfig[latestConsultation.safetyStatus].bg}`}>
                        <span className={`h-2.5 w-2.5 rounded-full ${safetyStatusConfig[latestConsultation.safetyStatus].dot}`}></span>
                        STATUS: {latestConsultation.safetyStatus}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      Attending: <strong className="text-slate-800">{latestConsultation.doctorId?.fullName || 'Dr. Amina Patel'}</strong> · {new Date(latestConsultation.createdAt).toLocaleDateString('en-KE')}
                    </div>
                  </div>
                  <div className="mt-4">
                    <h3 className="text-lg font-black text-slate-900">Diagnosis/Review</h3>
                    <p className="mt-1 text-slate-600 font-medium leading-relaxed">{latestConsultation.soapNote?.assessment}</p>
                    <p className="mt-3 bg-brand-50/50 p-4 rounded-2xl border border-brand-100/50 text-brand-900 text-sm font-semibold italic">
                      💡 "Patient Summary: You are recovering well. Keep taking the prescribed medication and ensure you get plenty of rest and stay hydrated."
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button onClick={() => setSelectedSoapNote(latestConsultation.soapNote)} className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs py-2.5 px-5 rounded-full transition shadow-sm">
                      View SOAP Note (Clinical Record)
                    </button>
                    <span className="text-xs font-extrabold text-brand-700">Clinical Verified ✓</span>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-slate-500">No consultation records found.</div>
              )}
            </section>

            {/* Vitals */}
            <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Vitals captured from last visit</p>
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
                    <article key={vital.title} className={`p-4 rounded-2xl border ${isFlagged ? 'bg-rose-50 text-rose-900 border-rose-200' : 'bg-slate-50'}`}>
                      <span className="text-xl">{vital.icon}</span>
                      <p className="text-xs font-bold text-slate-500 mt-2">{vital.title}</p>
                      <strong className="text-xl font-black block mt-1">{displayStr}</strong>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Upcoming Appointment & Quick Book */}
            <div className="grid md:grid-cols-2 gap-6">
              <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Nearest Upcoming Appointment</p>
                  {nearestUpcomingAppointment ? (
                    <div className="mt-4 space-y-2">
                      <strong className="text-lg font-black text-slate-900 capitalize">{nearestUpcomingAppointment.appointmentType.replace('_', ' ')}</strong>
                      <p className="text-sm">Attending: <strong>{nearestUpcomingAppointment.doctorId?.fullName}</strong></p>
                      <p className="text-sm">Location: <strong>{nearestUpcomingAppointment.facilityId?.name}</strong></p>
                      <p className="text-sm text-brand-700">Time: <strong>{new Date(nearestUpcomingAppointment.scheduledAt).toLocaleString()}</strong></p>
                    </div>
                  ) : (
                    <div className="mt-4 text-center py-6 border border-dashed rounded-2xl">
                      <p className="text-sm">No scheduled visits.</p>
                    </div>
                  )}
                </div>
                {nearestUpcomingAppointment && (
                  <div className="flex gap-2 mt-6 border-t pt-4">
                    <button onClick={() => setReschedulingAppointment(nearestUpcomingAppointment)} className="flex-1 bg-slate-100 text-slate-800 font-extrabold text-xs py-2.5 rounded-full">Reschedule</button>
                    <button onClick={() => setCancellingAppointment(nearestUpcomingAppointment)} className="flex-1 bg-rose-50 text-rose-700 font-extrabold text-xs py-2.5 rounded-full">Cancel</button>
                  </div>
                )}
              </section>

              <section className="bg-gradient-to-br from-brand-800 to-brand-950 text-white rounded-[28px] p-6 shadow-soft flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest bg-brand-600 px-2 py-0.5 rounded-md">Instant Booking</span>
                  <h3 className="text-xl font-black mt-2">Need a Specialist?</h3>
                  <p className="text-sm text-brand-100 mt-2">Book a new appointment instantly with our licensed medical practitioners.</p>
                </div>
                <button onClick={() => { setBookingStep(1); setSelectedDoctor(null); setShowBookingModal(true); }} className="mt-6 bg-white text-brand-950 font-black text-sm py-3 rounded-full">
                  Initiate Booking Flow 📅
                </button>
              </section>
            </div>

            {/* Medications */}
            <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Active Medications</p>
              {latestConsultation?.medications && latestConsultation.medications.length > 0 ? (
                <div className="grid gap-4 mt-4 sm:grid-cols-2">
                  {latestConsultation.medications.map((med) => {
                    const daysLeft = getMedicationDaysRemaining(med.startDate, med.durationDays);
                    const needsRefill = daysLeft <= 2;
                    return (
                      <article key={med.name} className={`p-4 rounded-2xl border ${needsRefill ? 'bg-rose-50 border-rose-200' : 'bg-slate-50'}`}>
                        <strong className="text-base font-black text-slate-900">{med.name}</strong>
                        <p className="text-xs mt-1">Dose: {med.frequency} · Remaining: {daysLeft} days</p>
                        {needsRefill && <span className="text-[10px] text-rose-700 font-black animate-pulse">Refill Soon ⚠️</span>}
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
          <section className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft space-y-4">
            <h2 className="text-lg font-black">Consultation History Log</h2>
            {consultations.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {consultations.map((con) => (
                  <article key={con._id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between">
                    <div>
                      <strong className="text-base font-black block">{con.soapNote?.assessment}</strong>
                      <span className="text-xs text-slate-500">Attending: {con.doctorId?.fullName} · {new Date(con.createdAt).toLocaleDateString()}</span>
                    </div>
                    <button onClick={() => setSelectedSoapNote(con.soapNote)} className="bg-brand-50 text-brand-800 font-extrabold text-xs py-2 px-4 rounded-full">View SOAP</button>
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
            <div className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft flex items-center justify-between">
              <h2 className="text-lg font-black">Manage Appointments</h2>
              <button onClick={() => { setBookingStep(1); setSelectedDoctor(null); setShowBookingModal(true); }} className="bg-brand-600 text-white font-black text-sm py-3 px-6 rounded-full">Book Visit 📅</button>
            </div>
            <div className="bg-white border border-slate-200 rounded-[28px] p-6 shadow-soft space-y-4">
              {appointments.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {appointments.map((appt) => (
                    <article key={appt._id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between">
                      <div>
                        <strong className="text-base font-black capitalize">{appt.appointmentType.replace('_', ' ')}</strong>
                        <p className="text-xs text-slate-500">Doctor: {appt.doctorId?.fullName} · Time: {new Date(appt.scheduledAt).toLocaleString()}</p>
                      </div>
                      {['pending', 'confirmed'].includes(appt.status) && (
                        <div className="flex gap-2">
                          <button onClick={() => setReschedulingAppointment(appt)} className="bg-slate-100 text-slate-800 font-bold text-xs py-2 px-4 rounded-full">Reschedule</button>
                          <button onClick={() => setCancellingAppointment(appt)} className="bg-rose-50 text-rose-700 font-bold text-xs py-2 px-4 rounded-full">Cancel</button>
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
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 z-30 flex justify-center shadow-lg">
        <button onClick={handleStartConsultation} disabled={actionBusy} className="w-full max-w-4xl bg-rose-600 text-white font-black text-base py-4 rounded-full shadow-md">
          🚨 Start New Consultation
        </button>
      </div>

      {/* Booking Stepped Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[32px] overflow-hidden shadow-xl border border-slate-200 flex flex-col max-h-[80vh]">
            <div className="bg-brand-900 text-white px-6 py-5 flex items-center justify-between">
              <h3 className="font-black text-lg">Book Appointment</h3>
              <button onClick={() => setShowBookingModal(false)} className="font-black">✕</button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              {bookingError && <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 font-bold text-xs">{bookingError}</div>}
              {bookingStep === 1 && (
                <div className="space-y-2">
                  <p className="text-xs font-black uppercase text-slate-500">1. Select Doctor</p>
                  {doctors.map((doc) => (
                    <button key={doc._id} onClick={() => { setSelectedDoctor(doc); setBookingStep(2); }} className="w-full text-left p-4 border rounded-2xl block hover:border-brand-600">
                      <strong className="text-base font-black block">{doc.fullName}</strong>
                      <span className="text-xs text-brand-700 font-extrabold">{doc.specialisation}</span>
                    </button>
                  ))}
                </div>
              )}
              {bookingStep === 2 && selectedDoctor && (
                <div className="space-y-4">
                  <p className="text-xs font-black uppercase text-slate-500">2. Select Date</p>
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: 4 }).map((_, i) => {
                      const dObj = new Date();
                      dObj.setDate(dObj.getDate() + i + 1);
                      const dateStr = dObj.toISOString().split('T')[0]!;
                      return (
                        <button key={dateStr} onClick={() => { setSelectedDate(dateStr); setBookingStep(3); }} className="p-3 border rounded-xl font-bold">
                          {dObj.toLocaleDateString()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {bookingStep === 3 && (
                <div className="space-y-4">
                  <p className="text-xs font-black uppercase text-slate-500">3. Select Slot</p>
                  <div className="grid grid-cols-3 gap-2">
                    {['09:00', '10:00', '11:00', '14:00', '15:00'].map((time) => (
                      <button key={time} onClick={() => { setSelectedTimeSlot(time); setBookingStep(4); }} className="p-2 border rounded-xl font-bold">
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {bookingStep === 4 && selectedDoctor && (
                <div className="space-y-4">
                  <p className="text-xs font-black uppercase text-slate-500">4. Confirm details</p>
                  <div className="bg-slate-50 p-4 border rounded-2xl text-xs space-y-1">
                    <p>Doctor: <strong>{selectedDoctor.fullName}</strong></p>
                    <p>Time: <strong>{selectedDate} at {selectedTimeSlot}</strong></p>
                  </div>
                  <button onClick={handleBookingConfirm} disabled={actionBusy} className="w-full bg-brand-600 text-white font-black py-3 rounded-full shadow">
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
          <div className="bg-white w-full max-w-md rounded-[32px] overflow-hidden p-6 space-y-4 shadow-xl border">
            <h3 className="text-lg font-black">Reschedule Appointment</h3>
            <p className="text-xs text-slate-500">Original: {new Date(reschedulingAppointment.scheduledAt).toLocaleString()}</p>
            <div>
              <p className="text-xs font-black uppercase text-slate-500">Select New Date</p>
              <input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} className="mt-2 w-full p-3 border rounded-xl" />
            </div>
            {rescheduleDate && (
              <div>
                <p className="text-xs font-black uppercase text-slate-500">Select New Time</p>
                <select value={rescheduleTimeSlot} onChange={(e) => setRescheduleTimeSlot(e.target.value)} className="mt-2 w-full p-3 border rounded-xl">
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
              <button onClick={() => setReschedulingAppointment(null)} className="flex-1 bg-slate-100 font-bold py-2.5 rounded-full">Cancel</button>
              <button onClick={handleRescheduleConfirm} disabled={!rescheduleDate || !rescheduleTimeSlot} className="flex-1 bg-brand-600 text-white font-black py-2.5 rounded-full">Reschedule</button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {cancellingAppointment && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[32px] overflow-hidden p-6 space-y-4 shadow-xl border">
            <h3 className="text-lg font-black">Cancel Appointment</h3>
            <p className="text-sm">Are you sure you want to cancel your appointment on {new Date(cancellingAppointment.scheduledAt).toLocaleString()}?</p>
            <input type="text" value={cancellationReason} onChange={(e) => setCancellationReason(e.target.value)} className="w-full p-3 border rounded-xl text-sm" placeholder="Reason for cancellation" />
            <div className="flex gap-2">
              <button onClick={() => setCancellingAppointment(null)} className="flex-1 bg-slate-100 font-bold py-2.5 rounded-full">Keep Visit</button>
              <button onClick={handleCancelConfirm} className="flex-1 bg-rose-600 text-white font-black py-2.5 rounded-full shadow">Confirm Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Read-Only SOAP Note Modal */}
      {selectedSoapNote && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-[32px] overflow-hidden shadow-xl border flex flex-col max-h-[80vh]">
            <div className="bg-brand-900 text-white px-6 py-5 flex items-center justify-between">
              <h3 className="font-black text-lg">Clinical SOAP Record</h3>
              <button onClick={() => setSelectedSoapNote(null)} className="font-black">✕</button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs font-semibold">
              <article className="bg-slate-50 p-4 border rounded-xl">
                <span className="block text-brand-900 uppercase text-[10px] font-bold">Subjective</span>
                <p className="mt-1 leading-relaxed text-slate-700">{selectedSoapNote.subjective}</p>
              </article>
              <article className="bg-slate-50 p-4 border rounded-xl">
                <span className="block text-brand-900 uppercase text-[10px] font-bold">Objective</span>
                <p className="mt-1 leading-relaxed text-slate-700">{selectedSoapNote.objective}</p>
              </article>
              <article className="bg-slate-50 p-4 border rounded-xl">
                <span className="block text-brand-900 uppercase text-[10px] font-bold">Assessment</span>
                <p className="mt-1 leading-relaxed text-slate-700">{selectedSoapNote.assessment}</p>
              </article>
              <article className="bg-slate-50 p-4 border rounded-xl">
                <span className="block text-brand-900 uppercase text-[10px] font-bold">Plan</span>
                <p className="mt-1 leading-relaxed text-slate-700">{selectedSoapNote.plan}</p>
              </article>
            </div>
          </div>
        </div>
      )}

      <LayoutFooter />
    </div>
  );
}
