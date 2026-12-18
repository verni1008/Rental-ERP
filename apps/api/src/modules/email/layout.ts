import { escapeHtml, html, raw, type SafeHtml } from './safe.js';
import type { EmailLocale } from './types.js';

export const DIRECTION: Readonly<Record<EmailLocale, 'ltr' | 'rtl'>> = {
  en: 'ltr',
  fr: 'ltr',
  ar: 'rtl',
};

/** Wraps body markup in a minimal, direction-aware HTML document. */
export function layout(locale: EmailLocale, title: string, body: SafeHtml): string {
  return html`<!doctype html>
    <html lang="${locale}" dir="${DIRECTION[locale]}">
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
      </head>
      <body>
        ${body}
      </body>
    </html>`.value;
}

export { escapeHtml, raw };
