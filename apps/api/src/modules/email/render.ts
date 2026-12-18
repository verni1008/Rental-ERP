import { RENDERERS } from './templates/index.js';
import type { EmailContent, EmailLocale, TemplateVars } from './types.js';

export class TemplateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TemplateError';
  }
}

export function renderTemplate<T extends keyof TemplateVars>(
  template: T,
  locale: EmailLocale,
  vars: TemplateVars[T],
): EmailContent {
  const byLocale = RENDERERS[template] as
    Record<EmailLocale, (v: TemplateVars[T]) => EmailContent> | undefined;
  const render = byLocale?.[locale];
  if (!render) throw new TemplateError(`No template ${template} for locale ${locale}`);
  return render(vars);
}
