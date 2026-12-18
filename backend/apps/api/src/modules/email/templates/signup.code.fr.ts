import { layout } from '../layout.js';
import { html } from '../safe.js';
import type { EmailContent, TemplateVars } from '../types.js';

export function signupCodeFr(v: TemplateVars['signup.code']): EmailContent {
  const subject = 'Votre code de vérification';
  return {
    subject,
    html: layout(
      'fr',
      subject,
      html`<p>Votre code de vérification est <strong>${v.code}</strong>.</p>
        <p>Il expire dans ${v.expiresInMinutes} minutes.</p>`,
    ),
    text: `Votre code de vérification est ${v.code}.\nIl expire dans ${v.expiresInMinutes} minutes.`,
  };
}
