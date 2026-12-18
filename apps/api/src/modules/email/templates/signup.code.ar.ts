import { layout } from '../layout.js';
import { html } from '../safe.js';
import type { EmailContent, TemplateVars } from '../types.js';

export function signupCodeAr(v: TemplateVars['signup.code']): EmailContent {
  const subject = 'رمز التحقق الخاص بك';
  return {
    subject,
    html: layout(
      'ar',
      subject,
      html`<p>رمز التحقق الخاص بك هو <strong>${v.code}</strong>.</p>
        <p>تنتهي صلاحيته خلال ${v.expiresInMinutes} دقائق.</p>`,
    ),
    text: `رمز التحقق الخاص بك هو ${v.code}.\nتنتهي صلاحيته خلال ${v.expiresInMinutes} دقائق.`,
  };
}
