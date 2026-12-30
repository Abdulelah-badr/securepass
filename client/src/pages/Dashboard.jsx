// User security dashboard (FR-06.1, 06.3-06.5, FR-08.1-08.4).
import { useCallback, useEffect, useState } from 'react';

import { IssueBars, LevelBars, TrendLine } from '../components/charts.jsx';
import { Alert, Button, Card, PageHeader, Spinner, Stat } from '../components/ui.jsx';
import { Link } from '../hooks/router.jsx';
import { useErrorMessage } from '../hooks/useErrorMessage.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { api } from '../services/api.js';
import { formatDate, formatNumber, levelText } from '../utils/format.js';

const PAGE_SIZE = 10;

export default function Dashboard() {
  const { t, lang } = useI18n();
  const errorMessage = useErrorMessage();
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState(null);

  const load = useCallback(async (p = page) => {
    try {
      const [s, h] = await Promise.all([api.historySummary(), api.history(p, PAGE_SIZE)]);
      setSummary(s);
      setHistory(h);
      setError(null);
    } catch (err) {
      setError(err);
    }
  }, [page]);

  useEffect(() => { load(page); }, [load, page]);

  async function remove(id) {
    try {
      await api.deleteHistory(id);
      await load(page);
    } catch (err) {
      setError(err);
    }
  }

  async function clearAll() {
    if (!window.confirm(t('dashboard.confirmClear'))) return;
    try {
      await api.clearHistory();
      setPage(1);
      await load(1);
    } catch (err) {
      setError(err);
    }
  }

  if (error && !summary) return <Alert kind="error">{errorMessage(error)}</Alert>;
  if (!summary || !history) return <div className="flex items-center gap-2 text-slate-500"><Spinner />{t('common.loading')}</div>;

  const pages = Math.max(1, Math.ceil(history.total / PAGE_SIZE));
  const empty = summary.totalAnalyses === 0;

  return (
    <div className="space-y-6">
      <PageHeader title={t('dashboard.title')} />
      {error && <Alert kind="error">{errorMessage(error)}</Alert>}
      {empty ? (
        <Card>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t('dashboard.empty')}</p>
          <Link to="/analyze" className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">{t('home.ctaAnalyze')}</Link>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label={t('dashboard.total')} value={formatNumber(summary.totalAnalyses, lang)} />
            <Stat label={t('dashboard.average')} value={summary.averageScore == null ? '–' : formatNumber(summary.averageScore, lang)} />
            <Stat label={t('dashboard.breachedShare')} value={formatNumber(summary.breachedShare, lang, { style: 'percent' })} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title={t('dashboard.distribution')}><LevelBars distribution={summary.strengthDistribution} /></Card>
            <Card title={t('dashboard.commonIssues')}><IssueBars issues={summary.commonIssues} /></Card>
          </div>
          <Card title={t('dashboard.trend')}><TrendLine points={summary.daily} /></Card>
          <Card
            title={t('dashboard.history')}
            actions={(
              <div className="flex flex-wrap gap-2">
                <a href={api.reportUrl} download className="inline-flex items-center rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">{t('dashboard.download')}</a>
                <Button variant="danger" className="py-1.5" onClick={clearAll}>{t('dashboard.clearAll')}</Button>
              </div>
            )}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-start text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800">
                    <th className="py-2 pe-3 text-start font-medium">{t('dashboard.date')}</th>
                    <th className="py-2 pe-3 text-start font-medium">{t('dashboard.level')}</th>
                    <th className="py-2 pe-3 text-start font-medium">{t('dashboard.score')}</th>
                    <th className="py-2 pe-3 text-start font-medium">{t('dashboard.issuesCol')}</th>
                    <th className="py-2 text-end font-medium"><span className="sr-only">{t('dashboard.actions')}</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.items.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pe-3 whitespace-nowrap text-slate-600 dark:text-slate-400">{formatDate(h.createdAt, lang)}</td>
                      <td className={`py-2.5 pe-3 font-medium whitespace-nowrap ${levelText(h.strengthLevel)}`}>{t(`levels.${h.strengthLevel}`)}</td>
                      <td className="py-2.5 pe-3 tabular-nums">{formatNumber(h.score, lang)}</td>
                      <td className="py-2.5 pe-3 text-slate-600 dark:text-slate-400">{h.issues.length ? formatNumber(h.issues.length, lang) : t('dashboard.noneIssues')}{h.breached && <span className="ms-2 rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-800 dark:bg-red-950 dark:text-red-200">!</span>}</td>
                      <td className="py-2.5 text-end"><Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => remove(h.id)}>{t('common.delete')}</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pages > 1 && (
              <div className="mt-4 flex items-center justify-between text-sm">
                <Button variant="secondary" className="py-1.5" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t('common.previous')}</Button>
                <span className="text-slate-500">{t('common.page', { page: formatNumber(page, lang), pages: formatNumber(pages, lang) })}</span>
                <Button variant="secondary" className="py-1.5" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>{t('common.next')}</Button>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
