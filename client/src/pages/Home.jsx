import { Link } from '../hooks/router.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';

const ICONS = {
  pattern: <path d="M4 6h16M4 12h10M4 18h6" />,
  breach: <><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.3-4.3" /></>,
  shield: <path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3z" />,
};

function Feature({ icon, title, body }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[icon]}</svg>
      </div>
      <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{body}</p>
    </div>
  );
}

export default function Home() {
  const { t } = useI18n();
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-10 py-6 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">{t('home.title')}</h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{t('home.subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/analyze" className="rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800">{t('home.ctaAnalyze')}</Link>
            <Link to="/generate" className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">{t('home.ctaGenerate')}</Link>
          </div>
        </div>
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white p-7 dark:border-teal-900 dark:from-teal-950 dark:to-slate-900">
          <h2 className="flex items-center gap-2 font-semibold text-teal-900 dark:text-teal-100">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
            {t('home.privacyTitle')}
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            {['privacy1', 'privacy2', 'privacy3'].map((k) => (
              <li key={k} className="flex gap-3"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600" />{t(`home.${k}`)}</li>
            ))}
          </ul>
        </div>
      </section>
      <section className="grid gap-5 md:grid-cols-3">
        <Feature icon="pattern" title={t('home.f1Title')} body={t('home.f1Body')} />
        <Feature icon="breach" title={t('home.f2Title')} body={t('home.f2Body')} />
        <Feature icon="shield" title={t('home.f3Title')} body={t('home.f3Body')} />
      </section>
    </div>
  );
}
