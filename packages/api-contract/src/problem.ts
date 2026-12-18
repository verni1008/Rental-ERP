import { Type, type Static } from 'typebox';

/** RFC 9457 problem details with a stable machine-readable `code`. */
/** One validation failure. Names the location, never the submitted value. */
export const ProblemFieldErrorSchema = Type.Object({
  in: Type.Union([Type.Literal('params'), Type.Literal('query'), Type.Literal('body')]),
  path: Type.String(),
  code: Type.String(),
  message: Type.String(),
});

export const ProblemDetailsSchema = Type.Object(
  {
    type: Type.String(),
    title: Type.String(),
    status: Type.Integer({ minimum: 100, maximum: 599 }),
    detail: Type.Optional(Type.String()),
    instance: Type.Optional(Type.String()),
    code: Type.String({ minLength: 1 }),
    errors: Type.Optional(Type.Array(ProblemFieldErrorSchema)),
  },
  { additionalProperties: true },
);
export type ProblemDetails = Static<typeof ProblemDetailsSchema>;
