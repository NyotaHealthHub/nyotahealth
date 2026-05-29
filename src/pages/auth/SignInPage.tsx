import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Footer } from '../../components/layout/Footer.js';
import { Header } from '../../components/layout/Header.js';
import { useAuth } from '../../hooks/useAuth.js';
import { getFriendlyAuthErrorMessage } from '../../lib/authErrors.js';

export function SignInPage() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('Sign in to access your workspace.');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      await signIn(email, password);
      navigate('/dashboard');
    } catch (caughtError) {
      setError(getFriendlyAuthErrorMessage(caughtError));
    } finally {
      setBusy(false);
      setStatus('Sign in to access your workspace.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header variant="auth" />

      <main className="mx-auto grid w-[min(1120px,calc(100%-16px))] min-h-[calc(100vh-180px)] place-items-center py-6">
        <section className="w-full max-w-xl rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-soft backdrop-blur-md sm:p-8">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Access</p>
          <h1 className="text-3xl font-extrabold tracking-[-0.05em] text-slate-900 sm:text-4xl">Sign in to your account</h1>
          <p className="mt-3 text-slate-600">Use your email and password to access your workspace.</p>

          <form className="mt-7 grid gap-4" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Email
              <input
                type="email"
                className="min-h-12 rounded-2xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-600/10"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>

            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Password
              <input
                type="password"
                className="min-h-12 rounded-2xl border border-slate-200 bg-white px-4 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-600/10"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </label>

            {error ? <p className="m-0 text-sm font-semibold text-rose-700">{error}</p> : null}
            <p className="m-0 text-sm text-slate-600" aria-live="polite">
              {status}
            </p>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand-600 px-5 font-bold text-white shadow-soft transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
            <Link className="text-brand-700 hover:text-brand-600" to="/signup">Create account</Link>
            <Link className="text-slate-600 hover:text-slate-900" to="/forgot-password">Forgot password?</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
