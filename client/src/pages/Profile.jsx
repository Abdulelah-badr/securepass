// Profile, password change and account deletion (FR-01.6, NFR-07.3).
import { useState } from 'react';

import PasswordInput from '../components/PasswordInput.jsx';
import { Alert, Button, Card, Field, inputClass, PageHeader } from '../components/ui.jsx';
import { useAuth } from '../hooks/auth.jsx';
import { useRouter } from '../hooks/router.jsx';
import { useErrorMessage } from '../hooks/useErrorMessage.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { api } from '../services/api.js';
import { formatDate } from '../utils/format.js';
import { usePolicyMinimum } from './AuthPages.jsx';

export default function Profile() {
  const { t, lang } = useI18n();
  const { user, setUser } = useAuth();
  const { navigate } = useRouter();
  const errorMessage = useErrorMessage();
  const minLength = usePolicyMinimum();

  const [details, setDetails] = useState({ name: user.name, email: user.email, currentPassword: '' });
  const [detailsMsg, setDetailsMsg] = useState(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState(null);
  const [deletePw, setDeletePw] = useState('');
  const [deleteMsg, setDeleteMsg] = useState(null);

  async function saveDetails(e) {
    e.preventDefault();
    const body = { name: details.name };
    if (details.email !== user.email) Object.assign(body, { email: details.email, currentPassword: details.currentPassword });
    try {
      const { user: updated } = await api.updateProfile(body);
      setUser(updated);
      setDetails((d) => ({ ...d, currentPassword: '' }));
      setDetailsMsg({ kind: 'success', text: t('profile.saved') });
    } catch (err) {
      setDetailsMsg({ kind: 'error', text: errorMessage(err) });
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    try {
      await api.changePassword(pw.currentPassword, pw.newPassword);
      setPw({ currentPassword: '', newPassword: '' });
      setPwMsg({ kind: 'success', text: t('profile.passwordChanged') });
    } catch (err) {
      setPwMsg({ kind: 'error', text: errorMessage(err) });
    }
  }

  async function deleteAccount(e) {
    e.preventDefault();
    if (!window.confirm(t('profile.deleteBody'))) return;
    try {
      await api.deleteAccount(deletePw);
      setUser(null);
      navigate('/');
    } catch (err) {
      setDeleteMsg({ kind: 'error', text: errorMessage(err) });
    }
  }

  const emailChanged = details.email !== user.email;

  return (
    <div className="space-y-6">
      <PageHeader title={t('profile.title')} intro={`${t('profile.memberSince', { date: formatDate(user.createdAt, lang) })} · ${t('profile.role', { role: user.role })}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('profile.details')}>
          <form onSubmit={saveDetails} className="space-y-4">
            {detailsMsg && <Alert kind={detailsMsg.kind}>{detailsMsg.text}</Alert>}
            <Field label={t('auth.name')}>{(id) => <input id={id} className={inputClass} required maxLength={80} value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />}</Field>
            <Field label={t('auth.email')} hint={t('profile.emailChangeNote')}>{(id) => <input id={id} type="email" dir="ltr" className={inputClass} required value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} />}</Field>
            {emailChanged && (
              <Field label={t('auth.currentPassword')}>{(id) => <PasswordInput id={id} value={details.currentPassword} onChange={(v) => setDetails({ ...details, currentPassword: v })} autoComplete="current-password" required />}</Field>
            )}
            <Button type="submit">{t('profile.save')}</Button>
          </form>
        </Card>
        <Card title={t('profile.changePassword')}>
          <form onSubmit={changePassword} className="space-y-4">
            {pwMsg && <Alert kind={pwMsg.kind}>{pwMsg.text}</Alert>}
            <Field label={t('auth.currentPassword')}>{(id) => <PasswordInput id={id} value={pw.currentPassword} onChange={(v) => setPw({ ...pw, currentPassword: v })} autoComplete="current-password" required />}</Field>
            <Field label={t('auth.newPassword')} hint={t('auth.passwordHint', { n: minLength })}>{(id) => <PasswordInput id={id} value={pw.newPassword} onChange={(v) => setPw({ ...pw, newPassword: v })} autoComplete="new-password" minLength={minLength} required />}</Field>
            <Button type="submit">{t('profile.changePassword')}</Button>
          </form>
        </Card>
      </div>
      <Card title={t('profile.deleteTitle')} className="border-red-200 dark:border-red-900">
        <form onSubmit={deleteAccount} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">{t('profile.deleteBody')}</p>
          {deleteMsg && <Alert kind={deleteMsg.kind}>{deleteMsg.text}</Alert>}
          <div className="max-w-sm">
            <Field label={t('auth.currentPassword')}>{(id) => <PasswordInput id={id} value={deletePw} onChange={setDeletePw} autoComplete="current-password" required />}</Field>
          </div>
          <Button type="submit" variant="danger">{t('profile.deleteButton')}</Button>
        </form>
      </Card>
    </div>
  );
}
