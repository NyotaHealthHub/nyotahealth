import { useState } from 'react';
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
      <a href={to} onClick={onClick} className={`${navBase} text-slate-600 hover:bg-slate-100 hover:text-slate-900`}>
        {label}
      </a>
    );
  }

  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `${navBase} ${isActive ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`
      }
    >
      {label}
    </NavLink>
  );
}

export function Header({ variant }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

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
    <header className="sticky top-3 z-20 mx-auto w-[min(1120px,calc(100%-16px))] rounded-[24px] border border-slate-200/80 bg-white/85 px-4 py-3 shadow-soft backdrop-blur-md sm:top-4 sm:px-5">
      <div className="flex items-center justify-between gap-4">
        <Link className="inline-flex items-center gap-3 font-extrabold tracking-tight text-slate-900" to="/">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-600 text-white">N</span>
          <span>Nyota Health</span>
        </Link>

        <button
          type="button"
          data-nav-toggle
          className="inline-flex h-11 items-center justify-center rounded-full border border-slate-200 bg-white px-4 font-semibold text-slate-900 md:hidden"
          aria-expanded={open}
          aria-controls="primary-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Close' : 'Menu'}
        </button>

        <nav
          id="primary-navigation"
          data-collapsed={open ? 'false' : 'true'}
          className={`${open ? 'flex' : 'hidden'} absolute left-0 top-[calc(100%+0.75rem)] w-full flex-col gap-2 rounded-[24px] border border-slate-200 bg-white p-3 shadow-soft md:static md:flex md:w-auto md:flex-row md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
        >
          {authLinks.map((item) => (
            <NavItem key={item.label} to={item.to} label={item.label} onClick={closeMenu} />
          ))}

          {variant === 'dashboard' ? (
            <>
              <span className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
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
