import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/** Libraries the brief bans (RULES.md, ADR-005): TypeBox + Ajv only. */
const banned = ['zod', 'class-validator', 'class-transformer', 'joi', '@hapi/joi', 'yup'];

export default tseslint.config(js.configs.recommended, ...tseslint.configs.recommended, {
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/ban-ts-comment': ['error', { 'ts-expect-error': 'allow-with-description' }],
    'no-restricted-imports': [
      'error',
      {
        paths: banned.map((name) => ({
          name,
          message: `Do not use ${name}. Validation is TypeBox + Ajv only (ADR-005).`,
        })),
        patterns: banned.map((name) => ({
          group: [`${name}/*`],
          message: `Do not use ${name}. Validation is TypeBox + Ajv only (ADR-005).`,
        })),
      },
    ],
  },
});
