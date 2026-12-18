import type { EmailContent, EmailLocale, TemplateVars } from '../types.js';
import { signupCodeAr } from './signup.code.ar.js';
import { signupCodeEn } from './signup.code.en.js';
import { signupCodeFr } from './signup.code.fr.js';

type Renderers = {
  [T in keyof TemplateVars]: Record<EmailLocale, (vars: TemplateVars[T]) => EmailContent>;
};

/**
 * Written templates. The brief lists 14 (TEMPLATE_IDS); only `signup.code` exists so far because the
 * copy for the others is content that has not been supplied. Add a template by adding its variables
 * to TemplateVars and one file per locale here.
 */
export const RENDERERS: Renderers = {
  'signup.code': { en: signupCodeEn, fr: signupCodeFr, ar: signupCodeAr },
};
