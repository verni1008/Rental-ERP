/** Marker for text that is already safe to place in HTML. Only created by `html` and `raw`. */
export class SafeHtml {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);

/** Merge fields are escaped unless they are SafeHtml. This is the only way templates build HTML. */
export function html(strings: TemplateStringsArray, ...values: unknown[]): SafeHtml {
  let out = strings[0] ?? '';
  values.forEach((v, i) => {
    out += (v instanceof SafeHtml ? v.value : escapeHtml(String(v))) + (strings[i + 1] ?? '');
  });
  return new SafeHtml(out);
}

/** For fixed, trusted markup written in the template itself. Never pass merge fields to it. */
export const raw = (markup: string): SafeHtml => new SafeHtml(markup);
