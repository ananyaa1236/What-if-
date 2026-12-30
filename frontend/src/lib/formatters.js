/**
 * Consistent number, currency (INR), percentage, and compact axis formatters.
 */

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 1,
});

const intFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return inrFormatter.format(Math.round(value));
}

export function formatCompactINR(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)}Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(0)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatCompactNumber(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)}k`;
  return `${sign}${numberFormatter.format(abs)}`;
}

export function formatMetricValue(value, format = 'number', unit = '') {
  if (value === null || value === undefined) return '—';
  if (format === 'text') return String(value);
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);

  switch (format) {
    case 'currency_inr':
      return formatINR(num);
    case 'percent':
      return `${num.toFixed(1)}%`;
    case 'integer':
      return `${intFormatter.format(num)}${unit ? ` ${unit}` : ''}`;
    default:
      return `${numberFormatter.format(num)}${unit && unit !== '₹' ? ` ${unit}` : ''}`;
  }
}

export function formatPrimaryValue(value, unit = '') {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  if (unit === '₹') return formatINR(value);
  if (unit === '%') return `${value.toFixed(1)}%`;
  return `${numberFormatter.format(value)}${unit ? ` ${unit}` : ''}`;
}

export function formatDelta(diff, unit = '') {
  if (typeof diff !== 'number' || Number.isNaN(diff)) return '—';
  if (Math.abs(diff) < 0.01) return 'No change';
  const sign = diff > 0 ? '+' : '−';
  const abs = Math.abs(diff);
  if (unit === '₹') return `${sign}${formatINR(abs)}`;
  if (unit === '%') return `${sign}${abs.toFixed(1)} pp`;
  return `${sign}${numberFormatter.format(abs)}${unit ? ` ${unit}` : ''}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function buildShareUrl(simulationId, parameters) {
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(parameters))));
  const base = window.location.origin;
  return `${base}/simulations/${encodeURIComponent(simulationId)}?params=${encodeURIComponent(encoded)}`;
}

export function parseShareParams(encoded) {
  if (!encoded) return null;
  try {
    return JSON.parse(decodeURIComponent(escape(atob(encoded))));
  } catch {
    return null;
  }
}
