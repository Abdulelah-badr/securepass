export const LEVELS = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];

const LEVEL_COLORS = ['bg-red-600', 'bg-orange-500', 'bg-amber-400', 'bg-lime-500', 'bg-emerald-600'];
const LEVEL_TEXT = ['text-red-600 dark:text-red-400', 'text-orange-600 dark:text-orange-400', 'text-amber-600 dark:text-amber-300', 'text-lime-700 dark:text-lime-400', 'text-emerald-700 dark:text-emerald-400'];

export function levelIndex(level) {
  const i = LEVELS.indexOf(level);
  return i < 0 ? 0 : i;
}

export const levelColor = (level) => LEVEL_COLORS[levelIndex(level)];
export const levelText = (level) => LEVEL_TEXT[levelIndex(level)];

export function formatNumber(value, lang = 'en', options = {}) {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 1, ...options }).format(value);
}

export function formatDate(value, lang = 'en') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

const UNITS = [['century', 3155695200], ['year', 31556952], ['month', 2629746], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];

// Splits a duration into the largest whole unit, for localized display.
export function durationParts(seconds, breached = false) {
  if (breached) return { key: 'instant' };
  if (!Number.isFinite(seconds) || seconds >= 3155695200 * 1000) return { key: 'centuries' };
  if (seconds < 1) return { key: 'lessThanSecond' };
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return { key: unit, n: Math.floor(seconds / size) };
  }
  return { key: 'lessThanSecond' };
}
