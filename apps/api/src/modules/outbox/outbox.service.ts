import { Injectable } from '@nestjs/common';
import { newId, outboxEvents, type Db } from '@rentalos-website/db';

export interface NewOutboxEvent {
  /** `<subject>.<verb>`, for example `lead.created` (ARCHITECTURE.md lists the names). */
  type: string;
  actor: string;
  /** Plain JSON. Must not contain secrets or codes. */
  data?: Record<string, unknown>;
  version?: number;
}

const TYPE = /^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/;

/**
 * Adds an event to the outbox. Call it with the transaction that changes the state, so the event
 * exists if and only if the change committed (ADR-008).
 */
@Injectable()
export class OutboxService {
  async add(db: Db, event: NewOutboxEvent): Promise<string> {
    if (!TYPE.test(event.type)) throw new Error(`Invalid event type: ${event.type}`);
    const id = newId();
    await db.insert(outboxEvents).values({
      id,
      type: event.type,
      actor: event.actor,
      data: event.data ?? {},
      version: event.version ?? 1,
    });
    return id;
  }
}
