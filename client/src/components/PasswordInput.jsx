// Password field with a visibility toggle (FR-10.1). Autocomplete, spellcheck and
// autocorrect are off so the browser doesn't save or send the value anywhere.
import { useState } from 'react';

import { useI18n } from '../i18n/I18nContext.jsx';
import { inputClass } from './ui.jsx';

function EyeIcon({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.1A10.4 10.4 0 0112 5c6.4 0 10 7 10 7a17.6 17.6 0 01-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 005.4-1.6" /></svg>
  );
}

export default function PasswordInput({ id, value, onChange, autoComplete = 'off', large = false, ...rest }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative" dir="ltr">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={256}
        className={`${inputClass} pe-12 font-mono ${large ? 'py-3 text-lg' : ''}`}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 end-0 flex items-center rounded-e-lg px-3 text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-slate-400 dark:hover:text-slate-100"
        aria-label={visible ? t('common.hide') : t('common.show')}
        aria-pressed={visible}
      >
        <EyeIcon open={!visible} />
      </button>
    </div>
  );
}
