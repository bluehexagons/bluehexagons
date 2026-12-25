// Stripe amounts use the currency's minor unit. ISK and UGX are exceptions:
// Stripe expects two-decimal amounts for charges even though Intl displays
// them without fractional digits.
export function formatMoney(minorUnits: number, currency: string): string {
  if (!Number.isSafeInteger(minorUnits)) return 'Amount too large';
  const code = currency.toUpperCase();
  try {
    const formatter = new Intl.NumberFormat(undefined, { style: 'currency', currency: code });
    const digits = code === 'ISK' || code === 'UGX' ? 2 : (formatter.resolvedOptions().maximumFractionDigits ?? 2);
    // Let Intl shift the decimal point without first rounding to a binary fraction.
    return formatter.format(`${minorUnits}e-${digits}` as Intl.StringNumericLiteral);
  } catch {
    return `${minorUnits} ${code} (minor units)`;
  }
}
