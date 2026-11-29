import i18n from '../i18n';

/**
 * Normalizes any Axios / runtime error into the standard WorldFashion shape:
 * { code: string, details: Array<{ field: string, code: string }>, status?: number }
 */
export function normalizeApiError(error) {
  if (error && typeof error === 'object' && error.__isNormalizedApiError) {
    return error;
  }

  if (!error || typeof error !== 'object') {
    return {
      code: 'UNKNOWN',
      details: [],
      status: 0,
      __isNormalizedApiError: true,
    };
  }

  // Network error / server unreachable / timeout without HTTP response
  if (!error.response) {
    return {
      code: 'NETWORK',
      details: [],
      status: 0,
      __isNormalizedApiError: true,
    };
  }

  const { status, data } = error.response;
  const code = typeof data?.code === 'string' && data.code.trim() ? data.code.trim() : 'UNKNOWN';
  const details = Array.isArray(data?.details) ? data.details : [];

  return {
    code,
    details,
    status,
    __isNormalizedApiError: true,
  };
}

export function getTranslatedError(error, t = i18n.t.bind(i18n)) {
  const normalized = normalizeApiError(error);
  return t(`errors.${normalized.code}`, {
    defaultValue: t('errors.UNKNOWN'),
  });
}

/**
 * Applies VALIDATION_ERROR details ([{ field, code }]) onto react-hook-form setError.
 */
export function applyValidationErrors(error, setError, t = i18n.t.bind(i18n)) {
  const normalized = normalizeApiError(error);
  if (!Array.isArray(normalized.details) || normalized.details.length === 0) {
    return false;
  }

  let applied = false;
  normalized.details.forEach((item) => {
    if (item?.field && typeof setError === 'function') {
      const fieldCode = item.code || 'VALIDATION_ERROR';
      setError(item.field, {
        type: 'server',
        message: t(`errors.${fieldCode}`, {
          defaultValue: t('errors.VALIDATION_ERROR'),
        }),
      });
      applied = true;
    }
  });

  return applied;
}
