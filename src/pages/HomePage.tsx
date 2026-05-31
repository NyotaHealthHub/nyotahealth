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
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      <Header variant="marketing" />

      <main className="mx-auto w-[min(1120px,calc(100%-16px))] py-4 sm:py-6">
        <section className="theme-card relative overflow-hidden lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:gap-8 lg:p-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-6 sm:p-8">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Healthcare operations, simplified</p>
            <h1 className="theme-heading max-w-[11ch] text-4xl sm:text-5xl lg:text-6xl">
              Coordinate care with clarity, speed, and less admin drag.
            </h1>
            <p className="theme-paragraph mt-5 max-w-3xl text-lg leading-8">
              Nyota Health gives care teams one responsive workspace for alerts, handoffs, and follow-up so patients never fall through the cracks.
            </p>

              <div className="flex flex-col gap-3 max-w-sm">
                <button
                  onClick={() => setShowDemoSelector(true)}
                  className="w-full inline-flex min-h-12 items-center justify-center rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200 px-5 font-black text-white shadow-soft transition-all"
                >
                  ⚡ Launch Interactive Demo
                </button>

                <Link
                  className="theme-btn-primary w-full text-center"
                  to="/signin"
                >
                 Sign In
                </Link>
                <Link
                  className="theme-btn-secondary w-full text-center"
                  to="/signup"
                >
                 Sign Up
                </Link>
              </div>

              {showDemoSelector && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
                  <div className="theme-card relative w-full max-w-2xl p-6 shadow-2xl transition-all sm:p-8">
                    <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.08em] text-brand-700">Explore Interactive Playgrounds</p>
                        <h3 className="theme-heading text-2xl mt-1">Select Demo Persona</h3>
                      </div>
                      <button 
                        onClick={() => setShowDemoSelector(false)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white">
                        ✕
                      </button>
                    </div>
                    
                    <p className="theme-paragraph text-sm mb-6">
                      Nyota Health coordinates clinical tasks smoothly. Experience the workflows as a primary patient or verified medical doctor.
                    </p>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Link
                        className="p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-brand-600 dark:hover:border-brand-500 rounded-2xl text-left hover:ring-4 hover:ring-brand-600/5 dark:hover:ring-brand-500/10 transition flex flex-col justify-between h-48 group"
                        to="/demo/patient">
                        <div>
                          <span className="text-[10px] font-black uppercase bg-brand-100 text-brand-800 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded">Primary Client</span>
                          <h4 className="theme-heading text-lg mt-3 group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">Patient Dashboard</h4>
                          <p className="theme-muted text-xs mt-1.5 leading-relaxed">Monitor vitals, prescriptions, refills, and calendar booking flows.</p>
                        </div>
                        <span className="text-brand-700 dark:text-brand-400 font-extrabold text-xs mt-3 block text-right group-hover:translate-x-1 transition-transform">Launch Patient Tour →</span>
                      </Link>

                      <Link
                        className="p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-brand-600 dark:hover:border-brand-500 rounded-2xl text-left hover:ring-4 hover:ring-brand-600/5 dark:hover:ring-brand-500/10 transition flex flex-col justify-between h-48 group"
                        to="/demo/doctor">
                        <div>
                          <span className="text-[10px] font-black uppercase bg-brand-100 text-brand-800 dark:bg-brand-950 dark:text-brand-300 px-2 py-0.5 rounded">Practitioner</span>
                          <h4 className="theme-heading text-lg mt-3 group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">Doctor Workspace</h4>
                          <p className="theme-muted text-xs mt-1.5 leading-relaxed">Review bookings, consult queues, KSTG audits, and override logs.</p>
                        </div>
                        <span className="text-brand-700 dark:text-brand-400 font-extrabold text-xs mt-3 block text-right group-hover:translate-x-1 transition-transform">Launch Doctor Tour →</span>
                      </Link>
                    </div>
                  </div>
                </div>
              )}

            <dl className="mt-8 grid gap-3 sm:grid-cols-3">
              {heroStats.map(([value, label]) => (
                <div key={label} className="theme-card p-4">
                  <dt className="theme-heading text-3xl">{value}</dt>
                  <dd className="theme-paragraph mt-2 text-sm">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <aside className="mt-8 grid gap-4 lg:mt-0">
            <div className="rounded-[18px] bg-brand-700 p-6 text-white shadow-soft dark:bg-brand-800">
              <span className="mb-3 inline-block text-xs font-bold uppercase tracking-[0.08em] text-cyan-200 dark:text-cyan-300">Live queue</span>
              <strong className="block text-2xl tracking-tight">18 tasks need attention</strong>
              <p className="mt-3 mb-0 leading-7 text-white/90">Escalations, reminders, and discharge steps are grouped by priority.</p>
            </div>
            <div className="theme-card p-6">
              <span className="mb-3 inline-block text-xs font-bold uppercase tracking-[0.08em] text-brand-700 dark:text-brand-400">Care metrics</span>
              <strong className="theme-heading block text-2xl tracking-tight">98.6% response rate</strong>
              <p className="theme-paragraph mt-3 mb-0 leading-7">Teams can see where work slows down and fix it before delays stack up.</p>
            </div>
          </aside>
        </section>

        <section id="platform" className="theme-card mt-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-6 sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700 dark:text-brand-400">Platform</p>
          <h2 className="theme-heading max-w-[12ch] text-3xl sm:text-4xl">Built for busy teams and real clinical workflows.</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {platformCards.map(([title, body]) => (
              <article key={title} className="theme-card p-6">
                <h3 className="theme-heading mb-2 mt-0 text-lg">{title}</h3>
                <p className="theme-paragraph m-0 leading-7">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="outcomes" className="theme-card mt-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-6 sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700 dark:text-brand-400">Outcomes</p>
          <h2 className="theme-heading max-w-[12ch] text-3xl sm:text-4xl">Responsive design, measurable impact.</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {outcomeCards.map(([title, body]) => (
              <div key={title} className="theme-card p-6">
                <strong className="theme-heading block text-lg">{title}</strong>
                <p className="theme-paragraph mt-2 mb-0 leading-7">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="contact" className="theme-card mt-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-6 text-center sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700 dark:text-brand-400">Contact</p>
          <h2 className="theme-heading mx-auto max-w-[12ch] text-3xl sm:text-4xl">Ready to see Nyota Health in action?</h2>
          <p className="theme-paragraph mx-auto mt-4 max-w-2xl leading-7">Start with a short demo and we’ll tailor the workflow to your team.</p>
          <a className="theme-btn-primary mt-5" href="mailto:hello@nyotahealth.com">
            hello@nyotahealth.com
          </a>
        </section>
      </main>

      <Footer />
    </div>
  );
}
