export const REDACTED = '[redacted]';

/**
 * Keys whose values never go into the audit log: secrets, tokens, codes, handoff URLs and
 * personal data (DATA_MODEL.md marks email, name and phone as PD; SECURITY.md: no codes or tokens in logs).
 */
const SENSITIVE_KEY =
  /pass(word)?|secret|token|authorization|cookie|api[_-]?key|signature|code(_hash)?$|handoff|^email|_email$|^name$|_name$|^phone|_phone$/i;

/** Deep copy with sensitive values replaced by "[redacted]". Arrays and nested objects are walked. */
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        SENSITIVE_KEY.test(k) ? REDACTED : redact(v),
      ]),
    );
  }
  return value;
}
