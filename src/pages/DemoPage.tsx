import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header.js';
import { Footer } from '../components/layout/Footer.js';

export function DemoPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <Header variant="marketing" />

      <main className="mx-auto w-[min(1120px,calc(100%-16px))] min-h-[calc(100vh-180px)] grid place-items-center py-6">
        <section className="w-full max-w-3xl rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-soft backdrop-blur-md sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <span className="bg-brand-50 text-brand-700 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">Interactive Playground</span>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Select Demo Experience</h1>
            <p className="text-sm text-slate-500 max-w-mg mx-auto leading-relaxed">Choose a persona below to instantly preview the live, fully functional Patient Dashboard or Doctor Workspace. No authentication required.</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Patient Card Option */}
            <Link
              className="p-5 bg-slate-50 border border-slate-200 hover:border-brand-600 rounded-2xl text-left hover:ring-4 hover:ring-brand-600/5 transition flex flex-col justify-between h-52 group shadow-sm"
              to="/demo/patient"
            >
              <div>
                <span className="text-[10px] font-black uppercase bg-brand-50 text-brand-700 px-2 py-0.5 rounded">Primary Client</span>
                <h4 className="text-lg font-black text-slate-900 mt-2">Patient Dashboard (Sharon Gatana)</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">Explore post-visit safety outcomes, active medication warning alerts, raw SOAP notes, and calendar consultation booking flows.</p>
              </div>
              <span className="text-brand-700 font-extrabold text-xs mt-4 block group-hover:translate-x-1 transition-transform">Launch Patient Tour →</span>
            </Link>

            {/* Doctor Card Option */}
            <Link
              className="p-5 bg-slate-50 border border-slate-200 hover:border-brand-600 rounded-2xl text-left hover:ring-4 hover:ring-brand-600/5 transition flex flex-col justify-between h-52 group shadow-sm"
              to="/demo/doctor">
              <div>
                <span className="text-[10px] font-black uppercase bg-brand-50 text-brand-700 px-2 py-0.5 rounded">Practitioner</span>
                <h4 className="text-lg font-black text-slate-900 mt-2">Doctor Workspace (Eugene Mutai)</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">Review incoming bookings, consult lists, collapsible Triple-Agent KSTG audits, clinical overrides, and private earnings analytics.</p>
              </div>
              <span className="text-brand-700 font-extrabold text-xs mt-4 block group-hover:translate-x-1 transition-transform">Launch Doctor Tour ⚡</span>
            </Link>
          </div>

          <div className="pt-4 border-t border-slate-100 text-center">
            <Link to="/" className="text-xs font-bold text-slate-500 hover:text-slate-950 transition-colors">
              ♤ Return to Landing Page
            </Link>
          </div>


        </section>
      </main>

      <Footer />
    </div>
  );
}
