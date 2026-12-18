import { Type, type Static } from 'typebox';

/** RFC 9457 problem details with a stable machine-readable `code`. */
export const ProblemDetailsSchema = Type.Object(
  {
    type: Type.String(),
    title: Type.String(),
    status: Type.Integer({ minimum: 100, maximum: 599 }),
    detail: Type.Optional(Type.String()),
    instance: Type.Optional(Type.String()),
    code: Type.String({ minLength: 1 }),
  },
  { additionalProperties: true },
);
export type ProblemDetails = Static<typeof ProblemDetailsSchema>;
