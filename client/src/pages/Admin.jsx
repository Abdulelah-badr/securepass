// Administrator dashboard (FR-05.1, FR-08.5, FR-09). The server enforces the admin
// role on every endpoint; hiding this page from regular users is only cosmetic.
import { useCallback, useEffect, useState } from 'react';

import { IssueBars, LevelBars, TrendLine } from '../components/charts.jsx';
import { Alert, Button, Card, Checkbox, Field, inputClass, PageHeader, Spinner, Stat } from '../components/ui.jsx';
import { useAuth } from '../hooks/auth.jsx';
import { useErrorMessage } from '../hooks/useErrorMessage.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { api } from '../services/api.js';
import { formatDate, formatNumber, LEVELS } from '../utils/format.js';

function Pager({ page, total, limit, onChange }) {
  const { t, lang } = useI18n();
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <Button variant="secondary" className="py-1.5" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t('common.previous')}</Button>
      <span className="text-slate-500">{t('common.page', { page: formatNumber(page, lang), pages: formatNumber(pages, lang) })}</span>
      <Button variant="secondary" className="py-1.5" disabled={page >= pages} onClick={() => onChange(page + 1)}>{t('common.next')}</Button>
    </div>
  );
}

function StatsTab() {
  const { t, lang } = useI18n();
  const errorMessage = useErrorMessage();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { api.adminStats().then(setStats).catch(setError); }, []);
  if (error) return <Alert kind="error">{errorMessage(error)}</Alert>;
  if (!stats) return <Spinner />;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t('admin.totalUsers')} value={formatNumber(stats.totalUsers, lang)} hint={`${t('admin.admins')}: ${formatNumber(stats.admins, lang)}`} />
        <Stat label={t('dashboard.total')} value={formatNumber(stats.totalAnalyses, lang)} />
        <Stat label={t('dashboard.average')} value={stats.averageScore == null ? '–' : formatNumber(stats.averageScore, lang)} />
        <Stat label={t('dashboard.breachedShare')} value={formatNumber(stats.breachedShare, lang, { style: 'percent' })} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('dashboard.distribution')}><LevelBars distribution={stats.strengthDistribution} /></Card>
        <Card title={t('dashboard.commonIssues')}><IssueBars issues={stats.commonIssues} limit={8} /></Card>
      </div>
      <Card title={t('dashboard.trend')}><TrendLine points={stats.daily} /></Card>
      <p className="text-xs text-slate-500 dark:text-slate-400">{t('admin.privacyNote')}</p>
    </div>
  );
}

function UsersTab() {
  const { t, lang } = useI18n();
  const { user: me } = useAuth();
  const errorMessage = useErrorMessage();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState(null);

  const load = useCallback(() => api.adminUsers(page, query).then(setData).catch(setError), [page, query]);
  useEffect(() => { load(); }, [load]);

  async function act(fn) {
    try {
      await fn();
      setError(null);
      await load();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Card>
      <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()); }}>
        <input className={inputClass} placeholder={t('admin.search')} aria-label={t('admin.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button type="submit" variant="secondary">{t('admin.search').split(' ')[0]}</Button>
      </form>
      {error && <div className="mb-4"><Alert kind="error">{errorMessage(error)}</Alert></div>}
      {!data ? <Spinner /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800">
                <th className="py-2 pe-3 text-start font-medium">{t('auth.name')}</th>
                <th className="py-2 pe-3 text-start font-medium">{t('admin.role')}</th>
                <th className="py-2 pe-3 text-start font-medium">{t('admin.status')}</th>
                <th className="py-2 text-end font-medium"><span className="sr-only">{t('dashboard.actions')}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.items.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id}>
                    <td className="py-2.5 pe-3">
                      <div className="font-medium">{u.name}{self && <span className="ms-2 text-xs text-slate-500">({t('admin.you')})</span>}</div>
                      <div className="text-xs text-slate-500" dir="ltr">{u.email}</div>
                    </td>
                    <td className="py-2.5 pe-3">{u.role}</td>
                    <td className="py-2.5 pe-3">{u.disabled ? <span className="text-red-600">{t('admin.disabled')}</span> : t('admin.active')}</td>
                    <td className="py-2.5 text-end whitespace-nowrap">
                      {!self && (
                        <div className="inline-flex gap-1">
                          <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => act(() => api.adminUpdateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' }))}>{u.role === 'admin' ? t('admin.makeUser') : t('admin.makeAdmin')}</Button>
                          <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => act(() => api.adminUpdateUser(u.id, { disabled: !u.disabled }))}>{u.disabled ? t('admin.enable') : t('admin.disable')}</Button>
                          <Button variant="ghost" className="px-2 py-1 text-xs text-red-600" onClick={() => window.confirm(t('admin.confirmDelete')) && act(() => api.adminDeleteUser(u.id))}>{t('common.delete')}</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">{formatNumber(data.total, lang)}</p>
          <Pager page={page} total={data.total} limit={data.limit} onChange={setPage} />
        </div>
      )}
    </Card>
  );
}

function PolicyTab() {
  const { t } = useI18n();
  const errorMessage = useErrorMessage();
  const [policy, setPolicy] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { api.policy().then((d) => setPolicy(d.policy)).catch((e) => setMsg({ kind: 'error', text: errorMessage(e) })); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!policy) return msg ? <Alert kind={msg.kind}>{msg.text}</Alert> : <Spinner />;
  const set = (k) => (v) => setPolicy((p) => ({ ...p, [k]: v }));

  async function save(e) {
    e.preventDefault();
    const { updatedAt, ...body } = policy; // eslint-disable-line no-unused-vars
    try {
      const { policy: saved } = await api.updatePolicy(body);
      setPolicy(saved);
      setMsg({ kind: 'success', text: t('admin.policySaved') });
    } catch (err) {
      setMsg({ kind: 'error', text: errorMessage(err) });
    }
  }

  return (
    <Card>
      <form onSubmit={save} className="max-w-xl space-y-5">
        <Alert kind="info">{t('admin.policyIntro')}</Alert>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.minimumLength')}>{(id) => <input id={id} type="number" min={8} max={64} className={inputClass} value={policy.minimumLength} onChange={(e) => set('minimumLength')(Number(e.target.value))} />}</Field>
          <Field label={t('admin.maximumLength')}>{(id) => <input id={id} type="number" min={64} max={256} className={inputClass} value={policy.maximumLength} onChange={(e) => set('maximumLength')(Number(e.target.value))} />}</Field>
        </div>
        <div className="space-y-2">
          <Checkbox label={t('admin.blockCommon')} checked={policy.blockCommonPasswords} onChange={set('blockCommonPasswords')} />
          <Checkbox label={t('admin.blockBreached')} checked={policy.blockBreachedPasswords} onChange={set('blockBreachedPasswords')} />
          <Checkbox label={t('admin.blockPersonal')} checked={policy.blockPersonalInfo} onChange={set('blockPersonalInfo')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('admin.maxRepeated')}>{(id) => <input id={id} type="number" min={2} max={10} className={inputClass} value={policy.maxRepeatedCharacters ?? ''} onChange={(e) => set('maxRepeatedCharacters')(e.target.value === '' ? null : Number(e.target.value))} />}</Field>
          <Field label={t('admin.minLevel')}>
            {(id) => (
              <select id={id} className={inputClass} value={policy.minimumStrengthLevel ?? ''} onChange={(e) => set('minimumStrengthLevel')(e.target.value || null)}>
                <option value="">{t('admin.none')}</option>
                {LEVELS.map((l) => <option key={l} value={l}>{t(`levels.${l}`)}</option>)}
              </select>
            )}
          </Field>
        </div>
        <Button type="submit">{t('common.save')}</Button>
      </form>
    </Card>
  );
}

const AUDIT_ACTIONS = ['AUTH_REGISTER', 'AUTH_LOGIN_SUCCESS', 'AUTH_LOGIN_FAILURE', 'AUTH_ACCOUNT_LOCKED', 'AUTH_LOGOUT', 'PASSWORD_RESET_REQUESTED', 'PASSWORD_RESET_COMPLETED', 'PASSWORD_CHANGED', 'PROFILE_UPDATED', 'ACCOUNT_DELETED', 'HISTORY_CLEARED', 'POLICY_UPDATED', 'ADMIN_USER_UPDATED', 'ADMIN_USER_DELETED', 'ACCESS_DENIED'];

function AuditTab() {
  const { t, lang } = useI18n();
  const errorMessage = useErrorMessage();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [error, setError] = useState(null);
  useEffect(() => { api.adminAudit(page, action).then(setData).catch(setError); }, [page, action]);

  return (
    <Card>
      <div className="mb-4 max-w-xs">
        <select aria-label={t('admin.action')} className={inputClass} value={action} onChange={(e) => { setPage(1); setAction(e.target.value); }}>
          <option value="">{t('admin.allActions')}</option>
          {AUDIT_ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      {error && <Alert kind="error">{errorMessage(error)}</Alert>}
      {!data ? <Spinner /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800">
                <th className="py-2 pe-3 text-start font-medium">{t('admin.time')}</th>
                <th className="py-2 pe-3 text-start font-medium">{t('admin.action')}</th>
                <th className="py-2 pe-3 text-start font-medium">{t('admin.outcome')}</th>
                <th className="py-2 pe-3 text-start font-medium">{t('admin.user')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-xs dark:divide-slate-800">
              {data.items.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 pe-3 whitespace-nowrap">{formatDate(a.timestamp, lang)}</td>
                  <td className="py-2 pe-3">{a.action}</td>
                  <td className={`py-2 pe-3 ${a.outcome === 'failure' ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}`}>{a.outcome}</td>
                  <td className="py-2 pe-3 text-slate-500" dir="ltr">{a.userId ? `…${a.userId.slice(-6)}` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} total={data.total} limit={data.limit} onChange={setPage} />
        </div>
      )}
    </Card>
  );
}

export default function Admin() {
  const { t } = useI18n();
  const [tab, setTab] = useState('stats');
  const tabs = { stats: StatsTab, users: UsersTab, policy: PolicyTab, audit: AuditTab };
  const Active = tabs[tab];
  return (
    <div>
      <PageHeader title={t('admin.title')} />
      <div role="tablist" aria-label={t('admin.title')} className="mb-6 flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
        {Object.keys(tabs).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === k ? 'bg-white shadow-sm dark:bg-slate-800' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}>
            {t(`admin.tabs.${k}`)}
          </button>
        ))}
      </div>
      <div role="tabpanel"><Active /></div>
    </div>
  );
}
