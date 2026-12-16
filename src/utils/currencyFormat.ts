export function formatCurrencyAmount(
  amount: number,
  currencyCode: string,
  symbol?: string,
  decimals?: number
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const digits =
    typeof decimals === 'number'
      ? Math.max(0, Math.min(3, decimals))
      : ['KWD', 'BHD', 'OMR'].includes(currencyCode.toUpperCase())
        ? 3
        : currencyCode.toUpperCase() === 'USD'
          ? 2
          : 0;

  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(safeAmount);

  const code = currencyCode.toUpperCase();
  if (code === 'USD' || symbol === '$') {
    return `$${formattedNumber}`;
  }

  return `${formattedNumber} ${symbol || code}`;
}

export function formatUsd(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const hasCents = Math.abs(safeAmount - Math.round(safeAmount)) > 0.001;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function formatExchangeRate(rate: number): string {
  if (!Number.isFinite(rate)) return '—';
  return rate < 1 ? rate.toFixed(4) : rate.toFixed(4).replace(/0+$/, '').replace(/\.$/, '.00');
}

export function formatUtcTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unavailable';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
