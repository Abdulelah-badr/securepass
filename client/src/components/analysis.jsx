// Components that present an analysis result (FR-10.3, NFR-04.3).
import { useI18n } from '../i18n/I18nContext.jsx';
import { durationParts, formatNumber, levelColor, levelIndex, levelText } from '../utils/format.js';

export function StrengthMeter({ score, level }) {
  const { t, lang } = useI18n();
  const idx = levelIndex(level);
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('analyzer.strength')}</div>
          <div className={`text-3xl font-bold ${levelText(level)}`}>{t(`levels.${level}`)}</div>
        </div>
        <div className="text-end">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('analyzer.score')}</div>
          <div className="text-3xl font-bold text-slate-900 dark:text-white">{formatNumber(score, lang)}<span className="text-base font-medium text-slate-400">/{formatNumber(100, lang)}</span></div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1.5" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={t('analyzer.score')}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-2.5 rounded-full ${i <= idx ? levelColor(level) : 'bg-slate-200 dark:bg-slate-800'}`} />
        ))}
      </div>
    </div>
  );
}

const SEVERITY_STYLE = {
  high: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
  medium: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function IssueList({ issues }) {
  const { t } = useI18n();
  if (!issues.length) return <p className="text-sm text-emerald-700 dark:text-emerald-400">{t('analyzer.noIssues')}</p>;
  return (
    <ul className="space-y-2.5">
      {issues.map((issue) => (
        <li key={issue.code} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
          <span className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${SEVERITY_STYLE[issue.severity]}`}>{t(`severity.${issue.severity}`)}</span>
          <span>{t(`issues.${issue.code}`)}</span>
        </li>
      ))}
    </ul>
  );
}

export function RecommendationList({ recommendations }) {
  const { t } = useI18n();
  return (
    <ul className="space-y-2.5">
      {recommendations.map((r) => (
        <li key={r.code} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
          <svg viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0 text-teal-600" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 111.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd" /></svg>
          <span>{t(`recs.${r.code}`)}</span>
        </li>
      ))}
    </ul>
  );
}

const SEGMENT_STYLE = {
  dictionary: 'bg-rose-500', sequence: 'bg-orange-500', keyboard: 'bg-amber-500', repeat: 'bg-fuchsia-500',
  date: 'bg-violet-500', year: 'bg-violet-500', bruteforce: 'bg-emerald-500',
};

// Shows the structure the estimator found. Characters are only shown when the
// user has chosen to reveal the password; otherwise each block shows its length.
export function SegmentBar({ segments, password, reveal }) {
  const { t } = useI18n();
  const chars = Array.from(password);
  const kinds = [...new Set(segments.map((s) => s.kind))];
  return (
    <div>
      <div className="flex flex-wrap gap-1" dir="ltr">
        {segments.map((s, i) => (
          <div key={i} className={`rounded-md px-2 py-1 font-mono text-xs text-white ${SEGMENT_STYLE[s.kind] ?? 'bg-slate-500'}`} title={t(`segments.${s.kind}`)}>
            {reveal ? chars.slice(s.start, s.end).join('') : '•'.repeat(Math.min(s.end - s.start, 24))}
          </div>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
        {kinds.map((k) => (
          <li key={k} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-sm ${SEGMENT_STYLE[k]}`} />{t(`segments.${k}`)}</li>
        ))}
      </ul>
    </div>
  );
}

export function CrackTimeTable({ crackTimes, breached }) {
  const { t, lang } = useI18n();
  const show = (seconds) => {
    const { key, n } = durationParts(seconds, breached);
    if (n === 1) return t(`duration.${key}One`);
    return t(`duration.${key}`, n === undefined ? undefined : { n: formatNumber(n, lang) });
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {crackTimes.map((c) => (
            <tr key={c.scenario}>
              <th scope="row" className="py-2 pe-4 text-start font-normal text-slate-600 dark:text-slate-400" title={c.assumption}>{t(`scenarios.${c.scenario}`)}</th>
              <td className="py-2 text-end font-medium text-slate-900 dark:text-slate-100">{show(c.seconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PolicyCompliance({ compliance }) {
  const { t, lang } = useI18n();
  const required = (r) => (r.rule === 'minimumStrengthLevel' ? t(`levels.${r.required}`) : typeof r.required === 'number' ? formatNumber(r.required, lang) : r.required);
  return (
    <div>
      <p className={`mb-3 text-sm font-semibold ${compliance.compliant ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
        {compliance.compliant ? t('analyzer.compliant') : t('analyzer.notCompliant')}
      </p>
      <ul className="space-y-1.5 text-sm">
        {compliance.rules.map((r) => (
          <li key={r.rule} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <span aria-hidden="true" className={r.passed ? 'text-emerald-600' : 'text-red-600'}>{r.passed ? '✓' : '✗'}</span>
            <span className="sr-only">{r.passed ? t('common.yes') : t('common.no')}</span>
            <span>
              {t(`policyRules.${r.rule}`, { required: required(r) })}
              {r.note && <span className="ms-1 text-slate-500"> {t(`policyRules.${r.note}`)}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
