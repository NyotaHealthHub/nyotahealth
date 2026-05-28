import { getCurrentYear } from '../../lib/year.js';

export function Footer() {
  return (
    <footer className="mx-auto mt-6 w-[min(1120px,calc(100%-16px))] rounded-[30px] border border-slate-200 bg-white/80 px-6 py-4 text-center text-sm text-slate-600 shadow-soft backdrop-blur-md">
      <p className="m-0">© {getCurrentYear()} Nyota Health</p>
    </footer>
  );
}
