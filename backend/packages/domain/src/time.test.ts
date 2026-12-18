import { describe, expect, it } from 'vitest';
import {
  Temporal,
  addDuration,
  fixedClock,
  formatInZone,
  isValidTimeZone,
  nowInstant,
  startOfDay,
  zonedFromUtc,
} from './index.js';

describe('time helpers', () => {
  it('uses an injectable clock', () => {
    expect(nowInstant(fixedClock('2026-03-01T10:00:00Z')).toString()).toBe('2026-03-01T10:00:00Z');
  });

  it('converts UTC to a zone', () => {
    const z = zonedFromUtc('2026-07-01T12:00:00Z', 'Asia/Dubai');
    expect(z.hour).toBe(16);
    expect(z.offset).toBe('+04:00');
  });

  it('startOfDay respects the zone', () => {
    const z = zonedFromUtc('2026-07-01T23:30:00Z', 'Asia/Kolkata'); // 05:00 on 2 July
    expect(startOfDay(z).toString()).toBe('2026-07-02T00:00:00+05:30[Asia/Kolkata]');
  });

  it('DST: adding a calendar day keeps wall time, adding 24 hours does not', () => {
    const before = zonedFromUtc('2026-03-07T17:00:00Z', 'America/New_York'); // 12:00 EST, DST starts 8 Mar
    expect(addDuration(before, { days: 1 }).toPlainTime().toString()).toBe('12:00:00');
    expect(addDuration(before, { hours: 24 }).toPlainTime().toString()).toBe('13:00:00');
  });

  it('DST: the spring-forward day is 23 hours long', () => {
    const start = startOfDay(zonedFromUtc('2026-03-08T12:00:00Z', 'America/New_York'));
    const next = startOfDay(addDuration(start, { days: 1 }));
    expect(start.until(next, { largestUnit: 'hours' }).hours).toBe(23);
  });

  it('validates time zones', () => {
    expect(isValidTimeZone('Europe/Paris')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
    expect(() => zonedFromUtc('2026-01-01T00:00:00Z', 'Mars/Olympus')).toThrow(RangeError);
  });

  it('formats in a zone', () => {
    const out = formatInZone('2026-07-01T12:00:00Z', 'Asia/Dubai', 'en');
    expect(out).toMatch(/4:00:00 PM/);
    expect(Temporal.Instant.from('2026-07-01T12:00:00Z').epochMilliseconds).toBeGreaterThan(0);
  });
});
