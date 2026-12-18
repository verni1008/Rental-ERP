import { Inject, Injectable } from '@nestjs/common';
import { emailMessages, newId, type Db } from '@rentalos-website/db';
import type { Env } from '@rentalos-website/env';
import { eq } from 'drizzle-orm';
import { ENV } from '../../config.js';
import { renderTemplate } from './render.js';
import { EMAIL_SENDER, type EmailSender } from './sender.js';
import { hashEmail, SuppressionList } from './suppression.js';
import { TEMPLATE_KIND, type EmailLocale, type TemplateVars } from './types.js';

export type SendStatus = 'sent' | 'failed' | 'suppressed';

export interface SendRequest<T extends keyof TemplateVars> {
  template: T;
  locale: EmailLocale;
  to: string;
  vars: TemplateVars[T];
  related?: { type: string; id: string };
  /** Signed one-click unsubscribe URL. Required for lifecycle emails; ignored for transactional ones. */
  unsubscribeUrl?: string;
}

export interface SendResult {
  messageId: string;
  status: SendStatus;
}

@Injectable()
export class EmailService {
  readonly suppressions: SuppressionList;

  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(EMAIL_SENDER) private readonly sender: EmailSender,
  ) {
    this.suppressions = new SuppressionList(() => this.hashKey());
  }

  private hashKey(): string {
    if (!this.env.FIELD_HASH_KEY)
      throw new Error('FIELD_HASH_KEY is required to send email (it hashes recipients)');
    return this.env.FIELD_HASH_KEY;
  }

  /**
   * Renders, applies the suppression list, sends and logs. Lifecycle emails get List-Unsubscribe
   * headers and are not sent to unsubscribed addresses; bounced or complained addresses get nothing.
   * The log row holds a hash of the recipient, never the address.
   */
  async send<T extends keyof TemplateVars>(db: Db, request: SendRequest<T>): Promise<SendResult> {
    const kind = TEMPLATE_KIND[request.template];
    if (!kind)
      throw new Error(`Template ${request.template} has no kind (transactional or lifecycle) yet`);
    if (kind === 'lifecycle' && !request.unsubscribeUrl) {
      throw new Error(`Lifecycle email ${request.template} needs an unsubscribeUrl`);
    }

    const content = renderTemplate(request.template, request.locale, request.vars);
    const messageId = newId();
    const base = {
      id: messageId,
      template: request.template,
      locale: request.locale,
      toHash: hashEmail(request.to, this.hashKey()),
      relatedType: request.related?.type ?? null,
      relatedId: request.related?.id ?? null,
    };

    const reason = await this.suppressions.reasonFor(db, request.to);
    if (reason && (reason !== 'unsubscribed' || kind === 'lifecycle')) {
      await db.insert(emailMessages).values({ ...base, status: 'suppressed' });
      return { messageId, status: 'suppressed' };
    }

    await db.insert(emailMessages).values({ ...base, status: 'queued' });
    const headers: Record<string, string> =
      kind === 'lifecycle'
        ? {
            'List-Unsubscribe': `<${request.unsubscribeUrl ?? ''}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          }
        : {};
    try {
      const receipt = await this.sender.send({
        from: this.env.EMAIL_FROM,
        to: request.to,
        subject: content.subject,
        html: content.html,
        text: content.text,
        headers,
      });
      await db
        .update(emailMessages)
        .set({ status: 'sent', providerMessageId: receipt.providerMessageId, sentAt: new Date() })
        .where(eq(emailMessages.id, messageId));
      return { messageId, status: 'sent' };
    } catch (error) {
      // The provider's message can contain the address; keep only the error class name.
      await db
        .update(emailMessages)
        .set({ status: 'failed', error: error instanceof Error ? error.name : 'Error' })
        .where(eq(emailMessages.id, messageId));
      return { messageId, status: 'failed' };
    }
  }
}
