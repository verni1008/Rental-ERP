import { Module } from '@nestjs/common';
import { EmailClient } from '@azure/communication-email';
import type { Env } from '@rentalos-website/env';
import { createTransport } from 'nodemailer';
import { ENV } from '../../config.js';
import { EmailService } from './email.service.js';
import { AcsSender, EMAIL_SENDER, SmtpSender, type EmailSender } from './sender.js';

export function createSender(env: Env): EmailSender {
  if (env.EMAIL_PROVIDER === 'acs') {
    if (!env.ACS_CONNECTION_STRING)
      throw new Error('ACS_CONNECTION_STRING is required when EMAIL_PROVIDER=acs');
    return new AcsSender(new EmailClient(env.ACS_CONNECTION_STRING));
  }
  return new SmtpSender(
    createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: false }),
  );
}

/** Needs ConfigModule (ENV). Import it where emails are sent (the worker). */
@Module({
  providers: [{ provide: EMAIL_SENDER, inject: [ENV], useFactory: createSender }, EmailService],
  exports: [EmailService],
})
export class EmailModule {}
