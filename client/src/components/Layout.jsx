import { useState } from 'react';

import { useAuth } from '../hooks/auth.jsx';
import { Link, useRouter } from '../hooks/router.jsx';
import { useTheme } from '../hooks/theme.js';
import { useI18n } from '../i18n/I18nContext.jsx';

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-teal-700" />
      <path d="M16 6l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V9l8-3z" fill="none" stroke="#ecfeff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 16l3 3 5-6" fill="none" stroke="#ecfeff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Layout({ children }) {
  const { t, toggle: toggleLang } = useI18n();
  const { theme, toggle: toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { path, navigate } = useRouter();
  const [open, setOpen] = useState(false);

  const links = [
    { to: '/analyze', label: t('nav.analyze') },
    { to: '/generate', label: t('nav.generate') },
    ...(user ? [{ to: '/dashboard', label: t('nav.dashboard') }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: t('nav.admin') }] : []),
  ];
  const linkClass = (to) => `rounded-lg px-3 py-2 text-sm font-medium transition ${path === to ? 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'}`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:shadow">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <nav className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3" aria-label="Main">
          <Link to="/" className="me-4 flex items-center gap-2.5 font-semibold tracking-tight" onClick={() => setOpen(false)}>
            <Logo />
            <span className="text-lg">{t('app.name')}</span>
          </Link>
          <div className="hidden items-center gap-1 md:flex">
            {links.map((l) => <Link key={l.to} to={l.to} className={linkClass(l.to)} aria-current={path === l.to ? 'page' : undefined}>{l.label}</Link>)}
          </div>
          <div className="ms-auto flex items-center gap-1">
            <button type="button" onClick={toggleLang} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">{t('nav.language')}</button>
            <button type="button" onClick={toggleTheme} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label={t('nav.theme')} aria-pressed={theme === 'dark'}>
              {theme === 'dark'
                ? <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
                : <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" /></svg>}
            </button>
            <div className="hidden items-center gap-1 md:flex">
              {user ? (
                <>
                  <Link to="/profile" className={linkClass('/profile')}>{user.name}</Link>
                  <button type="button" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" onClick={async () => { await logout(); navigate('/'); }}>{t('nav.logout')}</button>
                </>
              ) : (
                <>
                  <Link to="/login" className={linkClass('/login')}>{t('nav.login')}</Link>
                  <Link to="/register" className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800">{t('nav.register')}</Link>
                </>
              )}
            </div>
            <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800" aria-expanded={open} aria-controls="mobile-nav" aria-label={t('nav.menu')} onClick={() => setOpen((o) => !o)}>
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
          </div>
        </nav>
        {open && (
          <div id="mobile-nav" className="border-t border-slate-200 px-4 py-3 md:hidden dark:border-slate-800">
            <div className="flex flex-col gap-1">
              {links.map((l) => <Link key={l.to} to={l.to} className={linkClass(l.to)} onClick={() => setOpen(false)}>{l.label}</Link>)}
              {user ? (
                <>
                  <Link to="/profile" className={linkClass('/profile')} onClick={() => setOpen(false)}>{t('nav.profile')}</Link>
                  <button type="button" className="rounded-lg px-3 py-2 text-start text-sm font-medium text-slate-600 dark:text-slate-300" onClick={async () => { setOpen(false); await logout(); navigate('/'); }}>{t('nav.logout')}</button>
                </>
              ) : (
                <>
                  <Link to="/login" className={linkClass('/login')} onClick={() => setOpen(false)}>{t('nav.login')}</Link>
                  <Link to="/register" className={linkClass('/register')} onClick={() => setOpen(false)}>{t('nav.register')}</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {t('app.name')} · {t('app.tagline')} · {t('home.privacy1')}
      </footer>
    </div>
  );
}
