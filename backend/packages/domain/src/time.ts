import { Temporal } from '@js-temporal/polyfill';

export { Temporal };

/** Injectable clock so time-dependent code is testable. */
export interface Clock {
  now(): Temporal.Instant;
}

export const systemClock: Clock = { now: () => Temporal.Now.instant() };

export function fixedClock(instant: string | Temporal.Instant): Clock {
  const fixed = typeof instant === 'string' ? Temporal.Instant.from(instant) : instant;
  return { now: () => fixed };
}

export function nowInstant(clock: Clock = systemClock): Temporal.Instant {
  return clock.now();
}

export function isValidTimeZone(zone: string): boolean {
  try {
    Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO(zone);
    return true;
  } catch {
    return false;
  }
}

/** Throws RangeError for an invalid zone or timestamp. */
export function zonedFromUtc(utc: string | Temporal.Instant, zone: string): Temporal.ZonedDateTime {
  const instant = typeof utc === 'string' ? Temporal.Instant.from(utc) : utc;
  return instant.toZonedDateTimeISO(zone);
}

/** First instant of the local calendar day (handles days that start after midnight, e.g. DST gaps). */
export function startOfDay(value: Temporal.ZonedDateTime): Temporal.ZonedDateTime {
  return value.startOfDay();
}

/** Calendar units (days, months...) follow local wall time; time units are exact elapsed time. */
export function addDuration(
  value: Temporal.ZonedDateTime,
  duration: Temporal.DurationLike,
): Temporal.ZonedDateTime {
  return value.add(duration);
}

export function formatInZone(
  instant: string | Temporal.Instant,
  zone: string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'long' },
): string {
  const epoch = (typeof instant === 'string' ? Temporal.Instant.from(instant) : instant)
    .epochMilliseconds;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).format(epoch);
}
