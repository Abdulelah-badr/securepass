// Password analyzer (FR-02, FR-03, FR-04, FR-05.5, FR-10).
// The password lives only in React state on this page: never in the URL, local
// storage or analytics, and it's cleared when the page unmounts.
import { useEffect, useMemo, useRef, useState } from 'react';

import { CrackTimeTable, IssueList, PolicyCompliance, RecommendationList, SegmentBar, StrengthMeter } from '../components/analysis.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import { Alert, Button, Card, Checkbox, PageHeader, Spinner } from '../components/ui.jsx';
import { useAuth } from '../hooks/auth.jsx';
import { Link } from '../hooks/router.jsx';
import { useErrorMessage } from '../hooks/useErrorMessage.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { api } from '../services/api.js';
import { engine } from '../services/engine.js';
import { formatNumber } from '../utils/format.js';
import { quickCheck, RECOMMENDED_LENGTH } from '../utils/localStrength.js';

function QuickCheck({ password }) {
  const { t, lang } = useI18n();
  const q = quickCheck(password);
  return (
    <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-950" aria-live="polite">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium uppercase tracking-wide">{t('analyzer.quickTitle')}</span>
        <span>{t('analyzer.characters', { n: formatNumber(q.length, lang) })} · {t('analyzer.recommended', { n: formatNumber(RECOMMENDED_LENGTH, lang) })}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className={`h-full rounded-full transition-all ${q.belowMinimum ? 'bg-amber-500' : 'bg-teal-600'}`} style={{ width: `${q.progress * 100}%` }} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-2 text-xs">
        {Object.entries(q.classes).map(([k, on]) => (
          <li key={k} className={`rounded-full px-2.5 py-1 ${on ? 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200' : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
            {on ? '✓ ' : ''}{t(`analyzer.classes.${k}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Analyzer() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const errorMessage = useErrorMessage();
  const [password, setPassword] = useState('');
  const [checkBreach, setCheckBreach] = useState(true);
  const [reveal, setReveal] = useState(false);
  const [policy, setPolicy] = useState(null);
  const [result, setResult] = useState(null);
  const [analyzedPassword, setAnalyzedPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saveState, setSaveState] = useState({ status: 'idle' });
  const abortRef = useRef(null);

  useEffect(() => {
    api.policy().then((d) => setPolicy(d.policy)).catch(() => setPolicy(null));
    return () => abortRef.current?.abort();
  }, []);

  // Clear everything derived from the password when the user edits it.
  useEffect(() => {
    if (result && password !== analyzedPassword) {
      setResult(null);
      setSaveState({ status: 'idle' });
    }
  }, [password, analyzedPassword, result]);

  const enginePolicy = useMemo(() => {
    if (!policy) return null;
    const { updatedAt, ...rest } = policy; // eslint-disable-line no-unused-vars
    return rest;
  }, [policy]);

  async function onAnalyze(e) {
    e.preventDefault();
    if (!password) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setSaveState({ status: 'idle' });
    try {
      const userInputs = user ? [user.name, user.email] : [];
      const data = await engine.analyze({ password, userInputs, checkBreach, policy: enginePolicy }, controller.signal);
      setResult(data);
      setAnalyzedPassword(password);
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function onSave() {
    setSaveState({ status: 'saving' });
    try {
      await api.saveHistory(result.summaryToken);
      setSaveState({ status: 'saved' });
    } catch (err) {
      setSaveState({ status: 'error', error: err });
    }
  }

  function onClear() {
    setPassword('');
    setResult(null);
    setAnalyzedPassword('');
    setError(null);
  }

  const breach = result?.breach;
  const breachKind = breach?.status === 'found' ? 'error' : breach?.status === 'not_found' ? 'success' : 'info';

  return (
    <div>
      <PageHeader title={t('analyzer.title')} intro={t('analyzer.intro')} />

      <Card>
        <form onSubmit={onAnalyze} autoComplete="off">
          <label htmlFor="analyze-password" className="mb-2 block text-sm font-medium text-slate-800 dark:text-slate-200">{t('analyzer.label')}</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <PasswordInput id="analyze-password" large value={password} onChange={setPassword} placeholder={t('analyzer.placeholder')} aria-describedby="quick-check" />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={!password || loading} className="flex-1 py-3 sm:flex-none">
                {loading && <Spinner />}{loading ? t('analyzer.analyzing') : t('analyzer.analyze')}
              </Button>
              <Button type="button" variant="secondary" onClick={onClear} disabled={!password && !result} className="py-3">{t('analyzer.clear')}</Button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            <Checkbox label={t('analyzer.checkBreach')} checked={checkBreach} onChange={setCheckBreach} />
            <Checkbox label={t('analyzer.revealSegments')} checked={reveal} onChange={setReveal} />
          </div>
          <div id="quick-check"><QuickCheck password={password} /></div>
        </form>
      </Card>

      {error && <div className="mt-4"><Alert kind="error">{errorMessage(error)}</Alert></div>}

      {result && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3" aria-live="polite">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <StrengthMeter score={result.score} level={result.strengthLevel} />
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{t('analyzer.patternEntropy')}</dt>
                  <dd className="text-lg font-semibold">{t('analyzer.bits', { n: formatNumber(result.entropyBits, lang) })} <span className="text-sm font-normal text-slate-500" dir="ltr">{t('analyzer.guesses', { n: formatNumber(result.guessesLog10, lang) })}</span></dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{t('analyzer.naiveEntropy')}</dt>
                  <dd className="text-lg font-semibold">{t('analyzer.bits', { n: formatNumber(result.naiveEntropyBits, lang) })}</dd>
                  <dd className="text-xs text-slate-500 dark:text-slate-400">{t('analyzer.naiveHint')}</dd>
                </div>
              </dl>
              {breach && breach.status !== 'skipped' && (
                <div className="mt-4">
                  <Alert kind={breachKind}>
                    <p className="font-medium">{t(`analyzer.breach.${breach.status}`, { n: formatNumber(breach.count, lang) })}</p>
                    {breach.status === 'found' && <p className="mt-1 text-xs opacity-90">{t('analyzer.breachNote')}</p>}
                  </Alert>
                </div>
              )}
            </Card>

            <Card title={t('analyzer.issues')}><IssueList issues={result.issues} /></Card>

            <Card title={t('analyzer.structure')}>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{t('analyzer.structureHint')}</p>
              <SegmentBar segments={result.segments} password={analyzedPassword} reveal={reveal} />
            </Card>

            <Card title={t('analyzer.crackTimes')}>
              <CrackTimeTable crackTimes={result.crackTimes} breached={breach?.status === 'found'} />
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('analyzer.crackHint')}</p>
            </Card>
          </div>

          <div className="space-y-6">
            <Card title={t('analyzer.recommendations')}><RecommendationList recommendations={result.recommendations} /></Card>
            {result.policyCompliance && <Card title={t('analyzer.policy')}><PolicyCompliance compliance={result.policyCompliance} /></Card>}
            <Card>
              {user ? (
                <div className="space-y-3">
                  <Button className="w-full" onClick={onSave} disabled={!result.summaryToken || saveState.status === 'saving' || saveState.status === 'saved'}>
                    {saveState.status === 'saving' && <Spinner />}{saveState.status === 'saved' ? t('analyzer.saved') : t('analyzer.saveHistory')}
                  </Button>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t('analyzer.savedNote')}</p>
                  {saveState.status === 'error' && <Alert kind="error">{errorMessage(saveState.error)}</Alert>}
                </div>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400"><Link to="/login" className="font-medium text-teal-700 underline dark:text-teal-400">{t('analyzer.signInToSave')}</Link></p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
