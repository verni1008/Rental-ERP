import { createHmac } from 'node:crypto';
import { emailSuppressions, type Db } from '@rentalos-website/db';
import { eq } from 'drizzle-orm';

export type SuppressionReason = 'unsubscribed' | 'bounced' | 'complained';

/** Lower-case and trim only; Gmail dots and plus-tags are kept (DATA_MODEL.md). */
export const normaliseEmail = (email: string): string => email.trim().toLowerCase();

/** HMAC-SHA256 with FIELD_HASH_KEY. The address itself is never stored in email tables. */
export function hashEmail(email: string, key: string): string {
  return createHmac('sha256', key).update(normaliseEmail(email)).digest('hex');
}

export class SuppressionList {
  constructor(private readonly hashKey: () => string) {}

  async reasonFor(db: Db, email: string): Promise<SuppressionReason | undefined> {
    const [row] = await db
      .select({ reason: emailSuppressions.reason })
      .from(emailSuppressions)
      .where(eq(emailSuppressions.emailHash, hashEmail(email, this.hashKey())));
    return row?.reason as SuppressionReason | undefined;
  }

  /** Idempotent. A stronger reason (bounced, complained) is not downgraded to unsubscribed. */
  async add(db: Db, email: string, reason: SuppressionReason): Promise<void> {
    const emailHash = hashEmail(email, this.hashKey());
    await db
      .insert(emailSuppressions)
      .values({ emailHash, reason })
      .onConflictDoUpdate({
        target: emailSuppressions.emailHash,
        set: { reason },
        setWhere: eq(emailSuppressions.reason, 'unsubscribed'),
      });
  }
}
