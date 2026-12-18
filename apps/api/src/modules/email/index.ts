export {
  EmailService,
  type SendRequest,
  type SendResult,
  type SendStatus,
} from './email.service.js';
export { EmailModule, createSender } from './email.module.js';
export { renderTemplate, TemplateError } from './render.js';
export {
  SuppressionList,
  hashEmail,
  normaliseEmail,
  type SuppressionReason,
} from './suppression.js';
export {
  TEMPLATE_IDS,
  TEMPLATE_KIND,
  EMAIL_LOCALES,
  type EmailLocale,
  type TemplateId,
  type EmailKind,
} from './types.js';
export { escapeHtml, html, raw, SafeHtml } from './safe.js';
export {
  AcsSender,
  SmtpSender,
  EMAIL_SENDER,
  type EmailSender,
  type OutgoingEmail,
} from './sender.js';
