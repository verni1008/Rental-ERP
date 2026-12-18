import { layout } from '../layout.js';
import { html } from '../safe.js';
import type { EmailContent, TemplateVars } from '../types.js';

export function signupCodeEn(v: TemplateVars['signup.code']): EmailContent {
  const subject = 'Your verification code';
  return {
    subject,
    html: layout(
      'en',
      subject,
      html`<p>Your verification code is <strong>${v.code}</strong>.</p>
        <p>It expires in ${v.expiresInMinutes} minutes.</p>`,
    ),
    text: `Your verification code is ${v.code}.\nIt expires in ${v.expiresInMinutes} minutes.`,
  };
}
