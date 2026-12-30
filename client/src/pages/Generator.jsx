// Secure password generator (FR-07). Generation happens in the Python engine with
// the secrets module; the result is shown here and never stored.
import { useEffect, useRef, useState } from 'react';

import { Alert, Button, Card, Checkbox, PageHeader, Spinner } from '../components/ui.jsx';
import { useErrorMessage } from '../hooks/useErrorMessage.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { engine } from '../services/engine.js';
import { formatNumber } from '../utils/format.js';

const SEPARATORS = ['-', '_', '.', ' ', ''];

export default function Generator() {
  const { t, lang } = useI18n();
  const errorMessage = useErrorMessage();
  const [opts, setOpts] = useState({
    mode: 'password', length: 20, lowercase: true, uppercase: true, digits: true, symbols: true, excludeAmbiguous: false,
    words: 6, separator: '-', capitalize: false, includeNumber: false,
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);
  const set = (key) => (value) => setOpts((o) => ({ ...o, [key]: value }));

  const noClasses = opts.mode === 'password' && !(opts.lowercase || opts.uppercase || opts.digits || opts.symbols);

  async function generate() {
    if (noClasses) return;
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      setResult(await engine.generate(opts));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.password);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2500);
    } catch { /* clipboard blocked: user can still select the text */ }
  }

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  return (
    <div>
      <PageHeader title={t('generator.title')} intro={t('generator.intro')} />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <fieldset className="space-y-5">
            <legend className="sr-only">{t('generator.mode')}</legend>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800" role="radiogroup" aria-label={t('generator.mode')}>
              {['password', 'passphrase'].map((m) => (
                <button key={m} type="button" role="radio" aria-checked={opts.mode === m} onClick={() => set('mode')(m)}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${opts.mode === m ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-600 dark:text-slate-300'}`}>
                  {t(`generator.${m}`)}
                </button>
              ))}
            </div>

            {opts.mode === 'password' ? (
              <>
                <div>
                  <label htmlFor="gen-length" className="mb-2 block text-sm font-medium">{t('generator.length', { n: formatNumber(opts.length, lang) })}</label>
                  <input id="gen-length" type="range" min={8} max={128} value={opts.length} onChange={(e) => set('length')(Number(e.target.value))} className="w-full accent-teal-700" />
                </div>
                <div className="space-y-2">
                  {['lowercase', 'uppercase', 'digits', 'symbols', 'excludeAmbiguous'].map((k) => (
                    <Checkbox key={k} label={t(`generator.${k}`)} checked={opts[k]} onChange={set(k)} />
                  ))}
                </div>
                {noClasses && <Alert kind="warning">{t('generator.selectOne')}</Alert>}
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="gen-words" className="mb-2 block text-sm font-medium">{t('generator.words', { n: formatNumber(opts.words, lang) })}</label>
                  <input id="gen-words" type="range" min={4} max={12} value={opts.words} onChange={(e) => set('words')(Number(e.target.value))} className="w-full accent-teal-700" />
                </div>
                <div>
                  <span className="mb-2 block text-sm font-medium">{t('generator.separator')}</span>
                  <div className="flex gap-2" dir="ltr">
                    {SEPARATORS.map((s) => (
                      <button key={s || 'none'} type="button" onClick={() => set('separator')(s)} aria-pressed={opts.separator === s}
                        className={`min-w-10 rounded-md border px-3 py-1.5 font-mono text-sm ${opts.separator === s ? 'border-teal-600 bg-teal-50 dark:bg-teal-950' : 'border-slate-300 dark:border-slate-700'}`}>
                        {s === ' ' ? '␣' : s === '' ? '∅' : s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Checkbox label={t('generator.capitalize')} checked={opts.capitalize} onChange={set('capitalize')} />
                  <Checkbox label={t('generator.includeNumber')} checked={opts.includeNumber} onChange={set('includeNumber')} />
                </div>
              </>
            )}
            <Button className="w-full" onClick={generate} disabled={loading || noClasses}>
              {loading && <Spinner />}{result ? t('generator.regenerate') : t('generator.generate')}
            </Button>
          </fieldset>
        </Card>

        <Card className="lg:col-span-3">
          {error && <Alert kind="error">{errorMessage(error)}</Alert>}
          {result ? (
            <div className="space-y-4">
              <output className="block break-all rounded-xl bg-slate-900 p-5 font-mono text-lg leading-relaxed text-emerald-300 select-all dark:bg-black" dir="ltr" aria-live="polite">
                {result.password}
              </output>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm text-slate-600 dark:text-slate-400">{t('generator.entropy', { n: formatNumber(result.entropyBits, lang) })}</span>
                <Button variant="secondary" onClick={copy}>{copied ? t('common.copied') : t('common.copy')}</Button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('generator.copyNote')}</p>
            </div>
          ) : (
            <div className="flex h-full min-h-40 items-center justify-center text-sm text-slate-500">{t('generator.intro')}</div>
          )}
        </Card>
      </div>
    </div>
  );
}
