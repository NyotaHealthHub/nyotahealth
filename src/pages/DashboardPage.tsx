import { useMemo, useState } from 'react';

import { Footer } from '../components/layout/Footer.js';
import { Header } from '../components/layout/Header.js';
import { useAuth } from '../hooks/useAuth.js';

const doctors = [
  { name: 'Dr. Amina Patel', specialty: 'Internal Medicine', city: 'Nairobi', availability: 'Today 2:00 PM' },
  { name: 'Dr. Samuel Mensah', specialty: 'Cardiology', city: 'Accra', availability: 'Tomorrow 9:30 AM' },
  { name: 'Dr. Lila Okoye', specialty: 'Pediatrics', city: 'Lagos', availability: 'Today 5:15 PM' },
  { name: 'Dr. Karim Yusuf', specialty: 'Family Medicine', city: 'Kampala', availability: 'Mon 10:00 AM' }
];

const doctorTasks = [
  ['Today\'s Patients', '12', 'Active patients under your care'],
  ['Pending Tasks', '18', 'Items requiring your attention'],
  ['Active Alerts', '3', 'High-priority notifications'],
  ['Response Time', '4.2 min', 'Average team response time']
];

export function DashboardPage() {
  const { user, role } = useAuth();
  const [doctorQuery, setDoctorQuery] = useState('');

  const filteredDoctors = useMemo(() => {
    const query = doctorQuery.trim().toLowerCase();

    if (!query) {
      return doctors;
    }

    return doctors.filter((doctor) => {
      const haystack = `${doctor.name} ${doctor.specialty} ${doctor.city}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [doctorQuery]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header variant="dashboard" />

      <main className="mx-auto w-[min(1120px,calc(100%-16px))] py-4 sm:py-6">
        <section className="rounded-[32px] border border-slate-200 bg-white/80 p-6 shadow-soft backdrop-blur-md sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Welcome back</p>
          <h1 className="text-3xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-4xl">Your Clinical Workspace</h1>
          <p className="mt-3 text-slate-600">
            Signed in as <span className="font-semibold text-slate-900">{user?.email ?? 'Signed in user'}</span>
            {role ? <span className="font-semibold text-brand-700"> · {role}</span> : null}
          </p>

          {role === 'doctor' ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {doctorTasks.map(([title, value, body]) => (
                <article key={title} className="rounded-[18px] border border-slate-200 bg-white p-6">
                  <p className="text-sm font-semibold text-slate-500">{title}</p>
                  <strong className="mt-2 block text-2xl font-extrabold tracking-tight text-slate-900">{value}</strong>
                  <p className="mt-2 mb-0 text-sm leading-6 text-slate-600">{body}</p>
                </article>
              ))}
            </div>
          ) : null}
        </section>

        {role === 'patient' ? (
          <section className="mt-6 rounded-[30px] border border-slate-200 bg-white/80 p-6 shadow-soft backdrop-blur-md sm:p-8">
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Find Care</p>
            <h2 className="text-2xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-3xl">Search for a doctor</h2>
            <p className="mt-2 text-slate-600">Once you share more rules, this search can connect to your doctor directory.</p>

            <label className="mt-5 block text-sm font-semibold text-slate-700">
              Search doctors
              <input
                className="mt-2 min-h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-600/10"
                value={doctorQuery}
                onChange={(event) => setDoctorQuery(event.target.value)}
                placeholder="Search by name, specialty, or city"
              />
            </label>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              {filteredDoctors.map((doctor) => (
                <article key={doctor.name} className="rounded-[18px] border border-slate-200 bg-white p-5">
                  <strong className="block text-lg font-bold text-slate-900">{doctor.name}</strong>
                  <p className="mt-1 text-sm font-semibold text-brand-700">{doctor.specialty}</p>
                  <p className="mt-2 mb-0 text-sm leading-6 text-slate-600">
                    {doctor.city} · Available {doctor.availability}
                  </p>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {role === 'doctor' ? (
          <section className="mt-6 rounded-[30px] border border-slate-200 bg-white/80 p-6 shadow-soft backdrop-blur-md sm:p-8">
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Doctor Flow</p>
            <h2 className="text-2xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-3xl">Patient queue</h2>
            <div className="mt-6 grid gap-4">
              {[
                ['New Patient Admitted', 'John Doe · Room 305'],
                ['Medication Updated', 'Insulin dosage adjusted for Jane Smith'],
                ['Follow-up Scheduled', 'Post-op check for Robert Johnson']
              ].map(([title, body]) => (
                <article key={title} className="flex items-start gap-4 rounded-[18px] border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand-600/10 text-brand-700">
                    <span className="text-sm font-black uppercase">•</span>
                  </div>
                  <div>
                    <h3 className="mb-1 mt-0 text-base font-bold text-slate-900">{title}</h3>
                    <p className="mb-0 text-sm leading-6 text-slate-600">{body}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}
