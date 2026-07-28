/** Focus renders durations as "6h 59m", not decimals. Matching that matters for fidelity. */
export function formatHours(hours: number): string {
  if (hours <= 0) return '0h';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 60) return `${h + 1}h`;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatMoney(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatRate(amount: number, currency = 'USD'): string {
  return `${formatMoney(amount, currency)}/h`;
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

/**
 * Overhead ratio as minutes of unpaid work per billable hour. A ratio ("0.75×")
 * is accurate and means nothing; "+45 min unpaid per hour billed" is a sentence a
 * freelancer can act on.
 */
export function formatOverhead(ratio: number): string {
  const minutes = Math.round(ratio * 60);
  if (minutes < 60) return `+${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `+${h}h` : `+${h}h ${m}m`;
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
