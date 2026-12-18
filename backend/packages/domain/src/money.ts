/**
 * Money in integer minor units (ADR-009). Pure functions, no Node or DOM APIs.
 *
 * ROUNDING CONVENTION (negatives): "half-up" is implemented as round half AWAY FROM ZERO,
 * so 2.5 -> 3 and -2.5 -> -3 (the same rule as RentalOS `roundHalfUp`; it makes a refund
 * the exact mirror of a charge). Non-halves round to the nearest integer. Only exact
 * .5 ties differ from "half toward +infinity".
 */

export type CurrencyCode = string;

export interface Money {
  readonly amount: number; // integer minor units, always a safe integer
  readonly currency: CurrencyCode; // ISO 4217 upper-case
}

export type MoneyErrorCode =
  | 'INVALID_AMOUNT'
  | 'INVALID_CURRENCY'
  | 'INVALID_RATE'
  | 'INVALID_RATIOS'
  | 'CURRENCY_MISMATCH'
  | 'OVERFLOW'
  | 'DIVISION_BY_ZERO';

export class MoneyError extends Error {
  readonly code: MoneyErrorCode;
  constructor(code: MoneyErrorCode, message: string) {
    super(message);
    this.name = 'MoneyError';
    this.code = code;
  }
}

/** Decimal places of the minor unit. Currencies not listed use 2. */
const CURRENCY_EXPONENT: Readonly<Record<string, number>> = {
  // 0 decimals
  BIF: 0,
  CLP: 0,
  DJF: 0,
  GNF: 0,
  ISK: 0,
  JPY: 0,
  KMF: 0,
  KRW: 0,
  PYG: 0,
  RWF: 0,
  UGX: 0,
  VND: 0,
  VUV: 0,
  XAF: 0,
  XOF: 0,
  XPF: 0,
  // 3 decimals
  BHD: 3,
  IQD: 3,
  JOD: 3,
  KWD: 3,
  LYD: 3,
  OMR: 3,
  TND: 3,
};

export function currencyExponent(currency: CurrencyCode): number {
  assertCurrency(currency);
  return CURRENCY_EXPONENT[currency] ?? 2;
}

function assertCurrency(currency: string): void {
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new MoneyError(
      'INVALID_CURRENCY',
      'Currency must be a 3-letter upper-case ISO 4217 code',
    );
  }
}

function assertSafe(n: number): number {
  if (!Number.isSafeInteger(n)) throw new MoneyError('OVERFLOW', 'Amount is not a safe integer');
  return n;
}

function fromBig(n: bigint): number {
  if (n > BigInt(Number.MAX_SAFE_INTEGER) || n < -BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new MoneyError('OVERFLOW', 'Result exceeds the safe integer range');
  }
  return Number(n);
}

export function money(amount: number, currency: CurrencyCode): Money {
  assertCurrency(currency);
  if (!Number.isSafeInteger(amount)) {
    throw new MoneyError('INVALID_AMOUNT', 'Amount must be a safe integer in minor units');
  }
  return { amount: amount === 0 ? 0 : amount, currency }; // normalises -0
}

function sameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new MoneyError('CURRENCY_MISMATCH', `Cannot combine ${a.currency} and ${b.currency}`);
  }
}

export function add(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(assertSafe(a.amount + b.amount), a.currency);
}

export function subtract(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(assertSafe(a.amount - b.amount), a.currency);
}

export function multiplyInt(m: Money, n: number): Money {
  if (!Number.isSafeInteger(n))
    throw new MoneyError('INVALID_AMOUNT', 'Multiplier must be a safe integer');
  return money(fromBig(BigInt(m.amount) * BigInt(n)), m.currency);
}

export function compare(a: Money, b: Money): -1 | 0 | 1 {
  sameCurrency(a, b);
  return a.amount < b.amount ? -1 : a.amount > b.amount ? 1 : 0;
}

/** Integer division n/d rounded half away from zero (see convention above). */
function divRoundHalfUp(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new MoneyError('DIVISION_BY_ZERO', 'Division by zero');
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const neg = n < 0n;
  const abs = neg ? -n : n;
  const q = abs / d;
  const r = abs % d;
  const rounded = r * 2n >= d ? q + 1n : q;
  return neg ? -rounded : rounded;
}

/** Round the integer fraction numerator/denominator half-up (away from zero on ties). */
export function roundHalfUp(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new MoneyError('INVALID_AMOUNT', 'roundHalfUp needs safe integers');
  }
  return fromBig(divRoundHalfUp(BigInt(numerator), BigInt(denominator)));
}

/** A decimal rate held as integer `units` over 10^`scale`: "3.6725" -> { units: 36725n, scale: 4 }. */
export interface Rate {
  readonly units: bigint;
  readonly scale: number;
}

/** Parse a non-negative decimal string (the catalogue sends rates as strings). No floats. */
export function parseRate(rate: string): Rate {
  if (!/^\d+(\.\d+)?$/.test(rate))
    throw new MoneyError('INVALID_RATE', 'Rate must be a decimal string');
  const [whole = '0', frac = ''] = rate.split('.');
  return { units: BigInt(whole + frac), scale: frac.length };
}

function toRate(rate: string | Rate): Rate {
  return typeof rate === 'string' ? parseRate(rate) : rate;
}

/** amount * rate, rounded half-up to a whole minor unit. */
export function multiplyRate(m: Money, rate: string | Rate): Money {
  const r = toRate(rate);
  const exact = BigInt(m.amount) * r.units;
  return money(fromBig(divRoundHalfUp(exact, 10n ** BigInt(r.scale))), m.currency);
}

/**
 * Split `m` in proportion to non-negative integer `ratios` by largest remainder, so the parts
 * always sum to the original amount. Ties on the remainder go to the earlier index.
 * A negative amount is allocated as its mirror image.
 */
export function allocate(m: Money, ratios: readonly number[]): Money[] {
  if (ratios.length === 0 || ratios.some((r) => !Number.isSafeInteger(r) || r < 0)) {
    throw new MoneyError('INVALID_RATIOS', 'Ratios must be non-negative safe integers');
  }
  const total = ratios.reduce((s, r) => s + BigInt(r), 0n);
  if (total === 0n) throw new MoneyError('INVALID_RATIOS', 'Ratios must not all be zero');
  const neg = m.amount < 0;
  const abs = BigInt(neg ? -m.amount : m.amount);
  const shares = ratios.map((r, index) => {
    const exact = abs * BigInt(r);
    return { index, base: exact / total, rem: exact % total };
  });
  let left = abs - shares.reduce((s, x) => s + x.base, 0n);
  const order = [...shares].sort((a, b) =>
    a.rem === b.rem ? a.index - b.index : a.rem > b.rem ? -1 : 1,
  );
  for (const s of order) {
    if (left === 0n) break;
    s.base += 1n;
    left -= 1n;
  }
  return shares.map((s) => money(fromBig(neg ? -s.base : s.base), m.currency));
}

/**
 * Approximate conversion for display (WE-W08): `rate` is "1 <from> = rate <to>" as a decimal string.
 * Integer arithmetic on minor units; result is rounded half-up to the WHOLE local unit.
 */
export function convertApprox(m: Money, rate: string | Rate, to: CurrencyCode): Money {
  const r = toRate(rate);
  const fromExp = currencyExponent(m.currency);
  const toExp = currencyExponent(to);
  const whole = divRoundHalfUp(BigInt(m.amount) * r.units, 10n ** BigInt(fromExp + r.scale));
  return money(fromBig(whole * 10n ** BigInt(toExp)), to);
}

/** Exact decimal string of the amount, e.g. 330525 USD -> "3305.25". */
function toDecimalString(m: Money): string {
  const exp = currencyExponent(m.currency);
  const neg = m.amount < 0;
  const digits = String(neg ? -m.amount : m.amount).padStart(exp + 1, '0');
  const body = exp === 0 ? digits : `${digits.slice(0, -exp)}.${digits.slice(-exp)}`;
  return neg ? `-${body}` : body;
}

/** Locale-aware display with the ISO currency code shown (for example "USD 1,630.00"). */
export function formatMoney(m: Money, locale: string): string {
  const exp = currencyExponent(m.currency);
  const fmt = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: m.currency,
    currencyDisplay: 'code',
    minimumFractionDigits: exp,
    maximumFractionDigits: exp,
  });
  return fmt.format(toDecimalString(m) as unknown as number);
}
