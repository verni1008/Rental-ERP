export const EMAIL_LOCALES = ['en', 'fr', 'ar'] as const;
export type EmailLocale = (typeof EMAIL_LOCALES)[number];

/** Every template the brief lists (INTEGRATIONS.md section 4). */
export const TEMPLATE_IDS = [
  'signup.code',
  'signup.ready',
  'signup.delayed',
  'signup.resume_code',
  'lifecycle.day1',
  'lifecycle.day3',
  'lifecycle.trial_ending',
  'lifecycle.trial_ended',
  'demo.confirmed',
  'form.received',
  'newsletter.confirm',
  'migration.result',
  'roi.result',
  'staff.alert',
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/**
 * `transactional`: codes and confirmations, no List-Unsubscribe. `lifecycle`: List-Unsubscribe required.
 * The brief names only some templates; the others have no kind yet (see the task report).
 */
export type EmailKind = 'transactional' | 'lifecycle';

export const TEMPLATE_KIND: Readonly<Partial<Record<TemplateId, EmailKind>>> = {
  'signup.code': 'transactional',
  'signup.resume_code': 'transactional',
  'demo.confirmed': 'transactional',
  'lifecycle.day1': 'lifecycle',
  'lifecycle.day3': 'lifecycle',
  'lifecycle.trial_ending': 'lifecycle',
  'lifecycle.trial_ended': 'lifecycle',
};

export interface EmailContent {
  subject: string;
  /** Complete HTML document. */
  html: string;
  text: string;
}

/** Variables per template. Extend as templates are written. */
export interface TemplateVars {
  'signup.code': { code: string; expiresInMinutes: number };
}
