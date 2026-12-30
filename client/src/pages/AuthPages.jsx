// Sign in, registration and password recovery (FR-01.1, 01.2, 01.4).
import { useEffect, useState } from 'react';

import PasswordInput from '../components/PasswordInput.jsx';
import { Alert, Button, Card, Field, inputClass, Spinner } from '../components/ui.jsx';
import { useAuth } from '../hooks/auth.jsx';
import { Link, useRouter } from '../hooks/router.jsx';
import { useErrorMessage } from '../hooks/useErrorMessage.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { api } from '../services/api.js';

function AuthShell({ title, children, footer }) {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-center text-2xl font-bold tracking-tight">{title}</h1>
      <Card>{children}</Card>
      {footer && <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-400">{footer}</p>}
    </div>
  );
}

function fieldErrors(err, t) {
  const out = {};
  for (const d of err?.details ?? []) {
    out[d.field] = d.code ? t(`errors.${d.code}`) : d.message;
  }
  return out;
}

export function Login() {
  const { t } = useI18n();
  const { login } = useAuth();
  const { navigate } = useRouter();
  const errorMessage = useErrorMessage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      setPassword('');
      navigate('/dashboard');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.loginTitle')} footer={<>{t('auth.noAccount')} <Link to="/register" className="font-medium text-teal-700 underline dark:text-teal-400">{t('nav.register')}</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert kind="error">{errorMessage(error)}</Alert>}
        <Field label={t('auth.email')}>{(id) => <input id={id} type="email" required autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />}</Field>
        <Field label={t('auth.password')}>{(id) => <PasswordInput id={id} value={password} onChange={setPassword} autoComplete="current-password" required />}</Field>
        <div className="text-end text-sm"><Link to="/forgot-password" className="text-teal-700 underline dark:text-teal-400">{t('auth.forgot')}</Link></div>
        <Button type="submit" className="w-full" disabled={busy}>{busy && <Spinner />}{t('auth.loginButton')}</Button>
      </form>
    </AuthShell>
  );
}

export function usePolicyMinimum() {
  const [min, setMin] = useState(12);
  useEffect(() => { api.policy().then((d) => setMin(d.policy.minimumLength)).catch(() => {}); }, []);
  return min;
}

export function Register() {
  const { t } = useI18n();
  const { register } = useAuth();
  const { navigate } = useRouter();
  const errorMessage = useErrorMessage();
  const minLength = usePolicyMinimum();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const errors = fieldErrors(error, t);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(form);
      navigate('/analyze');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.registerTitle')} footer={<>{t('auth.haveAccount')} <Link to="/login" className="font-medium text-teal-700 underline dark:text-teal-400">{t('nav.login')}</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert kind="error">{errorMessage(error)}</Alert>}
        <Field label={t('auth.name')} error={errors.name}>{(id) => <input id={id} required maxLength={80} autoComplete="name" className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
        <Field label={t('auth.email')} error={errors.email}>{(id) => <input id={id} type="email" required autoComplete="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} dir="ltr" />}</Field>
        <Field label={t('auth.password')} hint={t('auth.passwordHint', { n: minLength })} error={errors.password}>
          {(id) => <PasswordInput id={id} value={form.password} onChange={(v) => setForm({ ...form, password: v })} autoComplete="new-password" minLength={minLength} required />}
        </Field>
        <Button type="submit" className="w-full" disabled={busy}>{busy && <Spinner />}{t('auth.registerButton')}</Button>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const { t } = useI18n();
  const errorMessage = useErrorMessage();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setDone((await api.forgotPassword(email)).message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.forgotTitle')} footer={<Link to="/login" className="text-teal-700 underline dark:text-teal-400">{t('auth.backToLogin')}</Link>}>
      {done ? <Alert kind="success">{done}</Alert> : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">{t('auth.forgotIntro')}</p>
          {error && <Alert kind="error">{errorMessage(error)}</Alert>}
          <Field label={t('auth.email')}>{(id) => <input id={id} type="email" required autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />}</Field>
          <Button type="submit" className="w-full" disabled={busy}>{busy && <Spinner />}{t('auth.sendLink')}</Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const { t } = useI18n();
  const { navigate } = useRouter();
  const errorMessage = useErrorMessage();
  const minLength = usePolicyMinimum();
  // The token arrives in the URL fragment, which browsers never send to servers or in Referer headers.
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash) window.history.replaceState({}, '', window.location.pathname); // drop the token from the address bar
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.resetPassword(token, password);
      navigate('/login');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.resetTitle')}>
      {!token ? <Alert kind="error">{t('auth.resetMissingToken')}</Alert> : (
        <form onSubmit={submit} className="space-y-4">
          {error && <Alert kind="error">{errorMessage(error)}</Alert>}
          <Field label={t('auth.newPassword')} hint={t('auth.passwordHint', { n: minLength })}>
            {(id) => <PasswordInput id={id} value={password} onChange={setPassword} autoComplete="new-password" minLength={minLength} required />}
          </Field>
          <Button type="submit" className="w-full" disabled={busy}>{busy && <Spinner />}{t('auth.resetButton')}</Button>
        </form>
      )}
    </AuthShell>
  );
}
