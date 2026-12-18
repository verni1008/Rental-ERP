import type { EmailClient } from '@azure/communication-email';
import type { Transporter } from 'nodemailer';

export interface OutgoingEmail {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>;
}

export interface SendReceipt {
  providerMessageId: string;
}

/** The port the email module sends through (INTEGRATIONS.md: `EmailSender`). */
export interface EmailSender {
  send(message: OutgoingEmail): Promise<SendReceipt>;
}

export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

/** SMTP: Mailpit locally (SMTP_HOST, SMTP_PORT). */
export class SmtpSender implements EmailSender {
  constructor(private readonly transporter: Pick<Transporter, 'sendMail'>) {}

  async send(message: OutgoingEmail): Promise<SendReceipt> {
    const info = (await this.transporter.sendMail({
      from: message.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      headers: message.headers,
    })) as { messageId?: string };
    return { providerMessageId: info.messageId ?? '' };
  }
}

/** Azure Communication Services Email. The `from` address must be a verified sender of the ACS domain. */
export class AcsSender implements EmailSender {
  constructor(private readonly client: Pick<EmailClient, 'beginSend'>) {}

  async send(message: OutgoingEmail): Promise<SendReceipt> {
    const poller = await this.client.beginSend({
      senderAddress: senderAddress(message.from),
      recipients: { to: [{ address: message.to }] },
      content: { subject: message.subject, html: message.html, plainText: message.text },
      headers: message.headers,
    });
    const result = await poller.pollUntilDone();
    if (result.status !== 'Succeeded')
      throw new Error(`ACS send ended with status ${result.status}`);
    return { providerMessageId: result.id };
  }
}

/** `Name <a@b.c>` -> `a@b.c` (ACS wants the bare address). */
export function senderAddress(from: string): string {
  return /<([^>]+)>/.exec(from)?.[1] ?? from;
}
