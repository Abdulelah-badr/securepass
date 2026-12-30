import { useI18n } from '../i18n/I18nContext.jsx';

// Maps an ApiError to a localized, user-friendly message (FR-10.5).
export function useErrorMessage() {
  const { t } = useI18n();
  return (err) => {
    if (!err) return '';
    if (err.code === 'NETWORK_ERROR') return t('common.networkError');
    const key = `errors.${err.code}`;
    const text = t(key);
    return text === key ? t('common.error') : text;
  };
}
