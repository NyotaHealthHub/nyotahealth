import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { Footer } from '../../components/layout/Footer.js';
import { Header } from '../../components/layout/Header.js';
import { useAuth } from '../../hooks/useAuth.js';
import { getFriendlyAuthErrorMessage } from '../../lib/authErrors.js';

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('Enter your email address to receive a password reset link.');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      await resetPassword(email);
      setMessage('Password reset email sent. Please check your inbox.');
      setEmail('');
    } catch (caughtError) {
      setError(getFriendlyAuthErrorMessage(caughtError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      <Header variant="auth" />

      <main className="mx-auto grid w-[min(1120px,calc(100%-16px))] min-h-[calc(100vh-180px)] place-items-center py-6">
        <section className="theme-card w-full max-w-xl p-6 sm:p-8 backdrop-blur-md bg-white/85 dark:bg-slate-900/85">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-brand-700">Access</p>
          <h1 className="theme-heading text-3xl sm:text-4xl">Reset your password</h1>
          <p className="theme-paragraph mt-3 text-sm">We’ll send a reset link to your email address.</p>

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

            {error ? <p className="m-0 text-sm font-semibold text-rose-700">{error}</p> : null}
            <p className="m-0 text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
              {message}
            </p>

            <button
              type="submit"
              disabled={busy}
              className="theme-btn-primary"
            >
              {busy ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
            <Link className="text-brand-700 hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300" to="/signin">Sign in</Link>
            <Link className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200" to="/signup">Create account</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
