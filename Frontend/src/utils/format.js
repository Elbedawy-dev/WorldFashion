/**
 * Format numeric values using Western Arabic digits (0-9) as required by WorldFashion rules.
 */
export function formatNumber(value, options = {}) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('en-US', options).format(num);
}

/**
 * Format EGP monetary values with Western digits (0-9).
 */
export function formatMoneyAmount(amount, { decimals } = {}) {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '0';
  const hasFraction = Math.abs(num % 1) > 0.001;
  const fractionDigits = decimals !== undefined ? decimals : hasFraction ? 2 : 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(num);
}

/**
 * Format Date/ISO string in Africa/Cairo timezone with Western digits (nu-latn).
 */
export function formatCairoDateTime(value, { locale = 'ar', mode = 'datetime' } = {}) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const resolvedLocale = locale?.startsWith('en') ? 'en-GB-u-nu-latn' : 'ar-EG-u-nu-latn';
  const baseOptions = { timeZone: 'Africa/Cairo' };

  if (mode === 'date') {
    return new Intl.DateTimeFormat(resolvedLocale, {
      ...baseOptions,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  }

  if (mode === 'time') {
    return new Intl.DateTimeFormat(resolvedLocale, {
      ...baseOptions,
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat(resolvedLocale, {
    ...baseOptions,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Generate an RFC4122 v4 UUID for Checkout Idempotency-Key header.
 */
export function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
