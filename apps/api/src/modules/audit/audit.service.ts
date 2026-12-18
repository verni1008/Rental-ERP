import { Injectable } from '@nestjs/common';
import { auditLog, newId, type Db } from '@rentalos-website/db';
import { redact } from './redact.js';

/** Who made the change: a staff user id (uuid), the system itself, or a verified RentalOS webhook. */
export type AuditActor = string;

export interface AuditEntry {
  actor: AuditActor;
  /** For example `lead.status_changed`. */
  action: string;
  recordType: string;
  recordId: string;
  before?: unknown;
  after?: unknown;
}

const ACTION = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Writes `audit_log` rows. Pass the transaction of the state change so the entry is atomic with it
 * (RULES.md). `before` and `after` are redacted here, whatever the caller passes.
 */
@Injectable()
export class AuditService {
  async record(db: Db, entry: AuditEntry): Promise<string> {
    if (!ACTION.test(entry.action)) throw new Error(`Invalid audit action: ${entry.action}`);
    if (entry.actor !== 'system' && entry.actor !== 'rentalos_webhook' && !UUID.test(entry.actor)) {
      throw new Error('Audit actor must be a staff user id, "system" or "rentalos_webhook"');
    }
    const id = newId();
    await db.insert(auditLog).values({
      id,
      actor: entry.actor,
      action: entry.action,
      recordType: entry.recordType,
      recordId: entry.recordId,
      before: entry.before === undefined ? null : redact(entry.before),
      after: entry.after === undefined ? null : redact(entry.after),
    });
    return id;
  }
}
