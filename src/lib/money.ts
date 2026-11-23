const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, decimals: 0 | 2) {
  const key = `${currency}:${decimals}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    formatters.set(key, f);
  }
  return f;
}

/** "38500.00" -> "₹38,500", "2800.50" -> "₹2,800.50". Money stays a string everywhere else; Number() is only used for display. */
export function formatMoney(value: string | null | undefined, currency = 'INR'): string {
  if (value == null) return '—';
  const n = Number(value);
  return Number.isFinite(n) ? formatter(currency, Number.isInteger(n) ? 0 : 2).format(n) : value;
}

/**
 * Parse user input ("38,500", "38500.5") into the API's money format ("38500.50").
 * Returns null when it is not a positive amount with at most 2 decimals.
 */
export function toMoneyString(input: string): string | null {
  const cleaned = input.replace(/[,\s₹]/g, '');
  const m = /^(\d{1,10})(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!m) return null;
  const whole = m[1].replace(/^0+(?=\d)/, '');
  const frac = (m[2] ?? '').padEnd(2, '0');
  const out = `${whole}.${frac}`;
  return toPaise(out) > 0 ? out : null;
}

/** Integer paise for exact comparisons/arithmetic ("38500.50" -> 3850050). Input must be a money string. */
export function toPaise(value: string): number {
  const [whole, frac = ''] = value.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0').slice(0, 2));
}

export function fromPaise(paise: number): string {
  return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`;
}
