import { Injectable } from '@nestjs/common';
import { outboxEvents, processedEvents, type Db, type OutboxEventRow } from '@rentalos-website/db';
import { and, asc, eq, isNull } from 'drizzle-orm';

export type OutboxEvent = OutboxEventRow;

/**
 * A module's reaction to events. `handle` runs inside the transaction that records the event as
 * processed for this consumer, so database effects commit exactly once. Effects outside the
 * database (email, HTTP) are at-least-once: make them idempotent by event id.
 */
export interface OutboxConsumer {
  /** Unique, stable name; it is the idempotency key together with the event id. */
  name: string;
  /** Event types handled, or `'*'` for all. */
  types: readonly string[] | '*';
  handle(event: OutboxEvent, tx: Db): Promise<void>;
}

export interface PublishResult {
  published: number;
  failures: { eventId: string; consumer: string; error: string }[];
}

class ConsumerFailure extends Error {
  constructor(
    readonly consumer: string,
    cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : 'consumer failed');
  }
}

/**
 * Delivers unpublished outbox events to consumers, oldest first, one transaction per event.
 * Safe to run concurrently (rows are locked with SKIP LOCKED) and safe to re-run (processed_events).
 * An event is marked published only after every matching consumer handled it; a failing
 * consumer leaves it unpublished, rolls back that event's work, and it is retried on the next run.
 */
@Injectable()
export class OutboxPublisher {
  private readonly consumers: OutboxConsumer[] = [];

  register(consumer: OutboxConsumer): void {
    if (this.consumers.some((c) => c.name === consumer.name))
      throw new Error(`Duplicate outbox consumer: ${consumer.name}`);
    this.consumers.push(consumer);
  }

  async runOnce(db: Db, options: { batchSize?: number } = {}): Promise<PublishResult> {
    const pending = await db
      .select({ id: outboxEvents.id })
      .from(outboxEvents)
      .where(isNull(outboxEvents.publishedAt))
      .orderBy(asc(outboxEvents.occurredAt), asc(outboxEvents.id))
      .limit(options.batchSize ?? 50);

    const result: PublishResult = { published: 0, failures: [] };
    for (const { id } of pending) {
      try {
        const done = await db.transaction(async (tx) => {
          const [event] = await tx
            .select()
            .from(outboxEvents)
            .where(and(eq(outboxEvents.id, id), isNull(outboxEvents.publishedAt)))
            .for('update', { skipLocked: true });
          if (!event) return false; // another runner has it, or it is already published
          for (const consumer of this.consumers) {
            if (consumer.types !== '*' && !consumer.types.includes(event.type)) continue;
            const claimed = await tx
              .insert(processedEvents)
              .values({ consumer: consumer.name, eventId: event.id })
              .onConflictDoNothing()
              .returning({ eventId: processedEvents.eventId });
            if (claimed.length === 0) continue; // this consumer already handled it
            try {
              await consumer.handle(event, tx);
            } catch (error) {
              throw new ConsumerFailure(consumer.name, error);
            }
          }
          await tx
            .update(outboxEvents)
            .set({ publishedAt: new Date() })
            .where(eq(outboxEvents.id, event.id));
          return true;
        });
        if (done) result.published += 1;
      } catch (error) {
        if (!(error instanceof ConsumerFailure)) throw error;
        result.failures.push({ eventId: id, consumer: error.consumer, error: error.message });
      }
    }
    return result;
  }
}
