import { useEffect } from 'react';

import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import { AuthProvider, useAuth } from './hooks/auth.jsx';
import { Link, RouterProvider, useRouter } from './hooks/router.jsx';
import { I18nProvider, useI18n } from './i18n/I18nContext.jsx';
import Admin from './pages/Admin.jsx';
import Analyzer from './pages/Analyzer.jsx';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/AuthPages.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Generator from './pages/Generator.jsx';
import Home from './pages/Home.jsx';
import Profile from './pages/Profile.jsx';

const ROUTES = {
  '/': { page: Home },
  '/analyze': { page: Analyzer },
  '/generate': { page: Generator },
  '/login': { page: Login, guestOnly: true },
  '/register': { page: Register, guestOnly: true },
  '/forgot-password': { page: ForgotPassword, guestOnly: true },
  '/reset-password': { page: ResetPassword },
  '/dashboard': { page: Dashboard, auth: true },
  '/profile': { page: Profile, auth: true },
  '/admin': { page: Admin, role: 'admin' },
};

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">{t('notFound.title')}</h1>
      <Link to="/analyze" className="mt-4 inline-block text-teal-700 underline dark:text-teal-400">{t('notFound.back')}</Link>
    </div>
  );
}

function Routes() {
  const { path, navigate } = useRouter();
  const { user, ready } = useAuth();
  const route = ROUTES[path];
  const blocked = route && ready && ((route.auth || route.role) && !user);
  const forbidden = route && ready && route.role && user && user.role !== route.role;
  const guestRedirect = route && ready && route.guestOnly && user;

  useEffect(() => {
    if (blocked) navigate('/login', { replace: true });
    else if (guestRedirect) navigate('/dashboard', { replace: true });
  }, [blocked, guestRedirect, navigate]);

  if (!route) return <NotFound />;
  if ((route.auth || route.role || route.guestOnly) && !ready) return <div className="flex justify-center py-16"><Spinner /></div>;
  if (blocked || guestRedirect) return null;
  if (forbidden) return <NotFound />;
  const Page = route.page;
  return <Page />;
}

export default function App() {
  return (
    <I18nProvider>
      <RouterProvider>
        <AuthProvider>
          <Layout>
            <Routes />
          </Layout>
        </AuthProvider>
      </RouterProvider>
    </I18nProvider>
  );
}
