import { useState } from 'react'
import { Link } from 'react-router-dom';

import { Footer } from '../components/layout/Footer.js';
import { Header } from '../components/layout/Header.js';

export function HomePage() {
  const [showDemoSelector, setShowDemoSelector] = useState(false)
  const heroStats: Array<[string, string]> = [
    ['27%', 'faster follow-up'],
    ['3.4x', 'fewer missed tasks'],
    ['24/7', 'care team visibility']
  ];

  const platformCards: Array<[string, string]> = [
    ['Unified coordination', 'Bring handoffs, notes, and reminders together in one shared workspace.'],
    ['Role-aware views', 'Show every teammate the tasks and insights that matter most to them.'],
    ['Clear escalation paths', 'Route urgent items quickly so the right people can respond without delay.']
  ];

  const outcomeCards: Array<[string, string]> = [
    ['Fewer missed handoffs', 'Notifications stay visible on desktop and mobile, so work keeps moving.'],
    ['Quicker decisions', 'Priority cues and compact summaries help teams act in seconds.'],
    ['Cleaner patient journeys', 'Simple workflows reduce friction for patients and staff alike.']
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header variant="marketing" />

      <main className="mx-auto w-[min(1120px,calc(100%-16px))] py-4 sm:py-6">
        <section className="relative overflow-hidden rounded-[32px] border border-slate-200 bg-white/80 p-6 shadow-soft backdrop-blur-md sm:p-8 lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:gap-8 lg:p-10">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Healthcare operations, simplified</p>
            <h1 className="max-w-[11ch] text-4xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-5xl lg:text-6xl">
              Coordinate care with clarity, speed, and less admin drag.
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
              Nyota Health gives care teams one responsive workspace for alerts, handoffs, and follow-up so patients never fall through the cracks.
            </p>

{showDemoSelector ? (
              <div className="p-6 bg-slate-100 border border-slate-200 rounded-[28px] space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Explore Interactive Demo</h3>
                  <button 
                    onClick={() => setShowDemoSelector(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-950 transition-colors">
                    ✕ Close
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    className="p-4 bg-white border border-slate-200 hover:border-brand-600 rounded-2xl text-left hover:ring-4 hover:ring-brand-600/5 transition flex flex-col justify-between h-44"
                    to="/demo/patient">
                    <div>
                      <span className="text-[9px] font-black uppercase bg-brand-50 text-brand-700 px-1.5 py-0.5 rounded">Primary Client</span>
                      <h4 className="text-base font-black text-slate-900 mt-2">Patient Dashboard</h4>
                      <p className="text-[10px] leading-relaxed text-slate-500 mt-1">Monitor vitals, course refills, and calendar booking flows.</p>
                    </div>
                    <span className="text-brand-700 font-extrabold text-xs mt-3 block text-center">Launch Patient Tour →</span>
                  </Link>

                  <Link
                    className="p-4 bg-white border border-slate-200 hover:border-brand-600 rounded-2xl text-left hover:ring-4 hover:ring-brand-600/5 transition flex flex-col justify-between h-44"
                    to="/demo/doctor">
                    <div>
                      <span className="text-[9px] font-black uppercase bg-brand-50 text-brand-700 px-1.5 py-0.5 rounded">Practitioner</span>
                      <h4 className="text-base font-black text-slate-900 mt-2">Doctor Workspace</h4>
                      <p className="text-[10px] leading-relaxed text-slate-500 mt-1">Review bookings, consult queues, KSTG audits, and override logs.</p>
                    </div>
                    <span className="text-brand-700 font-extrabold text-xs mt-3 block text-center">Launch Doctor Tour →</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 max-w-sm">
                <button
                  onClick={() => setShowDemoSelector(true)}
                  className="w-full inline-flex min-h-12 items-center justify-center rounded-full bg-slate-900 hover:bg-slate-800 px-5 font-black text-white shadow-soft transition-all"
                >
                  ⚡ Launch Interactive Demo
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand-600 px-5 font-bold text-white shadow-soft transition hover:bg-brand-700 text-center"
                    to="/signin"
                  >
                   Sign In
                  </Link>
                  <Link
                    className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-5 font-bold text-slate-900 shadow-sm transition hover:bg-slate-50 text-center"
                    to="/signup"
                  >
                   Sign Up
                  </Link>
                </div>
              </div>
            )}

            <dl className="mt-8 grid gap-3 sm:grid-cols-3">
              {heroStats.map(([value, label]) => (
                <div key={label} className="rounded-[18px] border border-slate-200 bg-white p-4">
                  <dt className="text-3xl font-extrabold tracking-tight text-slate-900">{value}</dt>
                  <dd className="mt-2 text-sm text-slate-600">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <aside className="mt-8 grid gap-4 lg:mt-0">
            <div className="rounded-[18px] bg-brand-700 p-6 text-white shadow-soft">
              <span className="mb-3 inline-block text-xs font-bold uppercase tracking-[0.08em] text-cyan-200">Live queue</span>
              <strong className="block text-2xl tracking-tight">18 tasks need attention</strong>
              <p className="mt-3 mb-0 leading-7 text-white/90">Escalations, reminders, and discharge steps are grouped by priority.</p>
            </div>
            <div className="rounded-[18px] border border-slate-200 bg-white p-6">
              <span className="mb-3 inline-block text-xs font-bold uppercase tracking-[0.08em] text-brand-700">Care metrics</span>
              <strong className="block text-2xl tracking-tight text-slate-900">98.6% response rate</strong>
              <p className="mt-3 mb-0 leading-7 text-slate-600">Teams can see where work slows down and fix it before delays stack up.</p>
            </div>
          </aside>
        </section>

        <section id="platform" className="mt-6 rounded-[30px] border border-slate-200 bg-white/80 p-6 shadow-soft backdrop-blur-md sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Platform</p>
          <h2 className="max-w-[12ch] text-3xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-4xl">Built for busy teams and real clinical workflows.</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {platformCards.map(([title, body]) => (
              <article key={title} className="rounded-[18px] border border-slate-200 bg-white p-6">
                <h3 className="mb-2 mt-0 text-lg font-bold text-slate-900">{title}</h3>
                <p className="m-0 leading-7 text-slate-600">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="outcomes" className="mt-6 rounded-[30px] border border-slate-200 bg-gradient-to-b from-slate-50 to-white/80 p-6 shadow-soft backdrop-blur-md sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Outcomes</p>
          <h2 className="max-w-[12ch] text-3xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-4xl">Responsive design, measurable impact.</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {outcomeCards.map(([title, body]) => (
              <div key={title} className="rounded-[18px] border border-slate-200 bg-white p-6">
                <strong className="block text-lg font-bold text-slate-900">{title}</strong>
                <p className="mt-2 mb-0 leading-7 text-slate-600">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="contact" className="mt-6 rounded-[30px] border border-slate-200 bg-white/80 p-6 text-center shadow-soft backdrop-blur-md sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Contact</p>
          <h2 className="mx-auto max-w-[12ch] text-3xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-4xl">Ready to see Nyota Health in action?</h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">Start with a short demo and we’ll tailor the workflow to your team.</p>
          <a className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-brand-600 px-5 font-bold text-white shadow-soft transition-colors hover:bg-brand-700" href="mailto:hello@nyotahealth.com">
            hello@nyotahealth.com
          </a>
        </section>
      </main>

      <Footer />
    </div>
  );
}
