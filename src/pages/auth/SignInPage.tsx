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
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      <Header variant="auth" />

      <main className="mx-auto grid w-[min(1120px,calc(100%-16px))] min-h-[calc(100vh-180px)] place-items-center py-6">
        <section className="theme-card w-full max-w-xl p-6 sm:p-8 backdrop-blur-md bg-white/85 dark:bg-slate-900/85">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Access</p>
          <h1 className="theme-heading text-3xl sm:text-4xl">Sign in to your account</h1>
          <p className="theme-paragraph mt-3 text-sm">Use your email and password to access your workspace.</p>

          <form className="mt-7 grid gap-4" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Email
              <input
                type="email"
                className="theme-input"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>

            <label className="grid gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Password
              <input
                type="password"
                className="theme-input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </label>

            {error ? <p className="m-0 text-sm font-semibold text-rose-700">{error}</p> : null}
            <p className="m-0 text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
              {status}
            </p>

            <button
              type="submit"
              disabled={busy}
              className="theme-btn-primary"
            >
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
            <Link className="text-brand-700 hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300" to="/signup">Create account</Link>
            <Link className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200" to="/forgot-password">Forgot password?</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
