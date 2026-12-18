import { describe, expect, it } from 'vitest';
import {
  MoneyError,
  add,
  allocate,
  compare,
  convertApprox,
  currencyExponent,
  formatMoney,
  money,
  multiplyInt,
  multiplyRate,
  parseRate,
  roundHalfUp,
  subtract,
} from './index.js';

const usd = (n: number) => money(n, 'USD');

describe('roundHalfUp (half away from zero)', () => {
  it.each([
    [5, 2, 3],
    [-5, 2, -3],
    [7, 2, 4],
    [-7, 2, -4],
    [1, 3, 0],
    [2, 3, 1],
    [-1, 3, 0],
    [-2, 3, -1],
    [10, 5, 2],
    [0, 7, 0],
    [5, -2, -3],
    [-5, -2, 3],
  ])('%i / %i = %i', (n, d, expected) => {
    expect(roundHalfUp(n, d)).toBe(expected);
  });
  it('rejects zero denominators', () => {
    expect(() => roundHalfUp(1, 0)).toThrow(MoneyError);
  });
});

describe('basic arithmetic', () => {
  it('adds, subtracts, compares, with negatives', () => {
    expect(add(usd(100), usd(-250))).toEqual(usd(-150));
    expect(subtract(usd(100), usd(250))).toEqual(usd(-150));
    expect(compare(usd(1), usd(2))).toBe(-1);
    expect(compare(usd(-1), usd(-1))).toBe(0);
    expect(compare(usd(3), usd(-3))).toBe(1);
  });
  it('rejects mixed currencies and bad input', () => {
    expect(() => add(usd(1), money(1, 'EUR'))).toThrow(/Cannot combine/);
    expect(() => money(1.5, 'USD')).toThrow(MoneyError);
    expect(() => money(1, 'usd')).toThrow(MoneyError);
  });
  it('multiplyInt matches WE example: 7 vehicles x $2.00 + $149.00 = $163.00', () => {
    expect(add(usd(14900), multiplyInt(usd(200), 7))).toEqual(usd(16300));
    expect(multiplyInt(usd(16300), 10)).toEqual(usd(163000));
    expect(multiplyInt(usd(-5), 3)).toEqual(usd(-15));
  });
  it('guards overflow', () => {
    const big = usd(Number.MAX_SAFE_INTEGER);
    expect(() => add(big, usd(1))).toThrow(expect.objectContaining({ code: 'OVERFLOW' }));
    expect(() => multiplyInt(big, 2)).toThrow(expect.objectContaining({ code: 'OVERFLOW' }));
    expect(() => subtract(usd(-Number.MAX_SAFE_INTEGER), usd(1))).toThrow(MoneyError);
    expect(() => money(Number.MAX_SAFE_INTEGER + 1, 'USD')).toThrow(MoneyError);
  });
});

describe('multiplyRate', () => {
  it.each([
    ['1.5', 3, 5], // 4.5 -> 5? 3*1.5 = 4.5 -> 5
    ['0.5', 5, 3],
    ['0.5', -5, -3],
    ['0.25', 2, 1], // 0.5 -> 1
    ['2', 7, 14],
    ['0.333', 1000, 333],
  ])('rate %s x %i = %i', (rate, amount, expected) => {
    expect(multiplyRate(usd(amount), rate).amount).toBe(expected);
  });
  it('parses rates without floats and rejects junk', () => {
    expect(parseRate('3.6725')).toEqual({ units: 36725n, scale: 4 });
    expect(() => parseRate('-1')).toThrow(MoneyError);
    expect(() => parseRate('1e3')).toThrow(MoneyError);
  });
});

describe('currencyExponent', () => {
  it.each([
    ['USD', 2],
    ['EUR', 2],
    ['AED', 2],
    ['JPY', 0],
    ['VND', 0],
    ['KWD', 3],
    ['BHD', 3],
    ['OMR', 3],
  ])('%s has %i decimals', (c, e) => expect(currencyExponent(c)).toBe(e));
});

describe('allocate', () => {
  it.each([
    [100, [1, 1, 1], [34, 33, 33]],
    [101, [1, 1, 1], [34, 34, 33]],
    [5, [1, 1], [3, 2]],
    [-5, [1, 1], [-3, -2]],
    [100, [70, 30], [70, 30]],
    [1, [0, 1], [0, 1]],
    [0, [1, 2], [0, 0]],
    [10, [3, 0, 3], [5, 0, 5]],
  ] as [number, number[], number[]][])('allocate %i by %j', (amount, ratios, expected) => {
    expect(allocate(usd(amount), ratios).map((m) => m.amount)).toEqual(expected);
  });
  it('rejects invalid ratios', () => {
    expect(() => allocate(usd(1), [])).toThrow(MoneyError);
    expect(() => allocate(usd(1), [0, 0])).toThrow(MoneyError);
    expect(() => allocate(usd(1), [-1, 2])).toThrow(MoneyError);
  });
  it('never loses or creates a unit (property test, deterministic PRNG)', () => {
    let seed = 123456789;
    const rnd = (max: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed % max;
    };
    for (let i = 0; i < 2000; i++) {
      const amount = rnd(2_000_000_001) - 1_000_000_000;
      const ratios: number[] = Array.from({ length: 1 + rnd(8) }, () => rnd(1000));
      if (ratios.reduce((a, b) => a + b, 0) === 0) ratios[0] = 1;
      const parts = allocate(usd(amount), ratios);
      expect(parts.reduce((s, p) => s + p.amount, 0)).toBe(amount);
      parts.forEach((p, k) => {
        if (ratios[k] === 0) expect(p.amount).toBe(0);
        const exact = (Math.abs(amount) * (ratios[k] ?? 0)) / ratios.reduce((a, b) => a + b, 0);
        expect(Math.abs(Math.abs(p.amount) - exact)).toBeLessThan(1);
      });
    }
  });
});

describe('convertApprox (WE-W08)', () => {
  it.each([
    [90000, '3.6725', 'AED', 330500],
    [14900, '84.90', 'INR', 1265000],
    [119000, '45.35', 'MUR', 5396700],
    [75000, '0.9210', 'EUR', 69100],
  ])('USD %i at %s -> %s', (amount, rate, to, expected) => {
    expect(convertApprox(usd(amount), rate, to)).toEqual(money(expected, to));
  });
  it('handles 0- and 3-decimal targets and negatives', () => {
    expect(convertApprox(usd(10000), '150.5', 'JPY')).toEqual(money(15050, 'JPY'));
    expect(convertApprox(usd(10000), '0.3085', 'KWD')).toEqual(money(31000, 'KWD')); // 30.85 -> 31
    expect(convertApprox(money(1000, 'JPY'), '0.0067', 'USD')).toEqual(usd(700)); // 6.7 -> 7 USD
    expect(convertApprox(usd(-90000), '3.6725', 'AED')).toEqual(money(-330500, 'AED'));
  });
});

describe('formatMoney', () => {
  it('shows the currency code and the right decimals', () => {
    expect(formatMoney(usd(163000), 'en')).toMatch(/^USD\s?1,630\.00$/);
    expect(formatMoney(usd(-5), 'en')).toMatch(/-USD\s?0\.05$|USD\s?-0\.05$/);
    expect(formatMoney(money(15050, 'JPY'), 'en')).toMatch(/^JPY\s?15,050$/);
    expect(formatMoney(money(1234567, 'KWD'), 'en')).toMatch(/^KWD\s?1,234\.567$/);
  });
  it('is locale aware', () => {
    expect(formatMoney(usd(163000), 'fr')).toMatch(/1\s?630,00/);
    expect(formatMoney(usd(163000), 'ar')).toContain('USD');
  });
});
