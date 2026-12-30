// Lightweight SVG charts for the dashboards. Every chart also renders its numbers
// as text so screen readers and colour-blind users get the same information.
import { useI18n } from '../i18n/I18nContext.jsx';
import { formatNumber, levelColor } from '../utils/format.js';

export function LevelBars({ distribution }) {
  const { t, lang } = useI18n();
  const max = Math.max(1, ...distribution.map((d) => d.count));
  return (
    <ul className="space-y-2.5">
      {distribution.map((d) => (
        <li key={d.level} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="text-slate-600 dark:text-slate-400">{t(`levels.${d.level}`)}</span>
          <span className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <span className={`block h-full rounded-full ${levelColor(d.level)}`} style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
          <span className="text-end font-medium tabular-nums text-slate-900 dark:text-slate-100">{formatNumber(d.count, lang)}</span>
        </li>
      ))}
    </ul>
  );
}

export function IssueBars({ issues, limit = 6 }) {
  const { t, lang } = useI18n();
  const top = issues.slice(0, limit);
  const max = Math.max(1, ...top.map((d) => d.count));
  if (!top.length) return <p className="text-sm text-slate-500">{t('dashboard.noneIssues')}</p>;
  return (
    <ul className="space-y-3">
      {top.map((d) => (
        <li key={d.code} className="text-sm">
          <div className="mb-1 flex justify-between gap-3 text-slate-700 dark:text-slate-300">
            <span className="line-clamp-1">{t(`issues.${d.code}`)}</span>
            <span className="font-medium tabular-nums">{formatNumber(d.count, lang)}</span>
          </div>
          <span className="block h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <span className="block h-full rounded-full bg-teal-600" style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TrendLine({ points }) {
  const { t, lang } = useI18n();
  if (points.length === 0) return <p className="text-sm text-slate-500">{t('dashboard.empty')}</p>;
  const W = 560; const H = 160; const P = 24;
  const xs = (i) => (points.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (points.length - 1));
  const ys = (v) => H - P - (v / 100) * (H - 2 * P);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(p.averageScore).toFixed(1)}`).join(' ');
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('dashboard.trend')} dir="ltr">
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={P} x2={W - P} y1={ys(v)} y2={ys(v)} className="stroke-slate-200 dark:stroke-slate-800" strokeDasharray="4 4" />
            <text x={4} y={ys(v) + 4} className="fill-slate-400 text-[10px]">{v}</text>
          </g>
        ))}
        <path d={d} fill="none" className="stroke-teal-600" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => <circle key={p.date} cx={xs(i)} cy={ys(p.averageScore)} r="3.5" className="fill-teal-600" />)}
      </svg>
      <figcaption className="sr-only">
        {points.map((p) => `${p.date}: ${formatNumber(p.averageScore, lang)}`).join(', ')}
      </figcaption>
    </figure>
  );
}
