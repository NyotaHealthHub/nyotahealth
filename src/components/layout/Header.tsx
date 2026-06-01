import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth.js';

export type HeaderVariant = 'marketing' | 'auth' | 'dashboard';

interface HeaderProps {
  variant: HeaderVariant;
}

const navBase = 'rounded-full px-3 py-2 text-sm font-semibold transition-colors';

function NavItem({ to, label, onClick }: { to: string; label: string; onClick?: () => void }) {
  if (to.startsWith('#')) {
    return (
      <a href={to} onClick={onClick} className={`${navBase} text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white`}>
        {label}
      </a>
    );
  }

  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `${navBase} ${isActive ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'}`
      }
    >
      {label}
    </NavLink>
  );
}

export function Header({ variant }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || document.documentElement.classList.contains('dark');
    }
    return false;
  });
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = (): void => {
    setIsDark((prev) => !prev);
  };

  const closeMenu = (): void => setOpen(false);

  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/signin');
  };

  const authLinks =
    variant === 'auth'
      ? [
          { to: '/', label: 'Home' },
          { to: '/signin', label: 'Sign In' },
          { to: '/signup', label: 'Sign Up' },
          { to: '/forgot-password', label: 'Forgot Password' }
        ]
      : variant === 'dashboard'
        ? [{ to: '/', label: 'Home' }]
        : [
            { to: '#platform', label: 'Platform' },
            { to: '#outcomes', label: 'Outcomes' },
            { to: '#contact', label: 'Contact' },
            { to: '/signin', label: 'Sign In' },
            { to: '/signup', label: 'Sign Up' }
          ];

  return (
    <header className="sticky top-3 z-20 mx-auto w-[min(1120px,calc(100%-16px))] rounded-[24px] border border-white/40 bg-white/70 px-4 py-3 shadow-soft backdrop-blur-md sm:top-4 sm:px-5 dark:border-white/5 dark:bg-slate-900/60">
      <div className="flex items-center justify-between gap-4">
        <Link className="inline-flex items-center gap-3 font-extrabold tracking-tight text-slate-900 dark:text-white" to="/">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-600 text-white">N</span>
          <span>Nyota Health</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-nav-toggle
            className="inline-flex h-11 items-center justify-center rounded-full border border-white/40 bg-white/70 px-4 font-semibold text-slate-900 md:hidden dark:border-white/5 dark:bg-slate-950/60 dark:text-slate-100 backdrop-blur-sm"
            aria-expanded={open}
            aria-controls="primary-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>

        <nav
          id="primary-navigation"
          data-collapsed={open ? 'false' : 'true'}
          className={`${open ? 'flex' : 'hidden'} absolute left-0 top-[calc(100%+0.75rem)] w-full flex-col gap-2 rounded-[24px] border border-white/40 bg-white/70 p-3 shadow-soft md:static md:flex md:w-auto md:flex-row md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0 md:shadow-none dark:border-white/5 dark:bg-slate-900/60 md:dark:bg-transparent backdrop-blur-md md:backdrop-blur-none`}
        >
          {authLinks.map((item) => (
            <NavItem key={item.label} to={item.to} label={item.label} onClick={closeMenu} />
          ))}

          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-full bg-slate-100 p-2 text-slate-700 hover:bg-slate-200 transition-colors focus:outline-none dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 h-9 w-9 flex items-center justify-center font-bold text-base md:ml-2"
            title="Toggle color scheme"
            aria-label="Toggle color scheme"
          >
            {isDark ? '☀️' : '🌙'}
          </button>

          {variant === 'dashboard' ? (
            <>
              <span className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {user?.email ?? 'Signed in user'}
                {role ? ` · ${role}` : ''}
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-700"
              >
                Sign Out
              </button>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
