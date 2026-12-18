import { describe, expect, it } from 'vitest';
import { ApiError, createClient } from './index.js';

describe('sdk client', () => {
  it('calls a route and returns the typed body', async () => {
    const calls: { url: string; method?: string }[] = [];
    const client = createClient({
      baseUrl: 'http://api.test/',
      fetch: async (url, init) => {
        calls.push({ url: String(url), ...(init?.method ? { method: init.method } : {}) });
        return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
      },
    });
    const r = await client.call('healthLive');
    expect(r).toEqual({ status: 'ok' });
    expect(calls).toEqual([{ url: 'http://api.test/health/live', method: 'GET' }]);
  });

  it('throws ApiError with the problem details', async () => {
    const client = createClient({
      baseUrl: 'http://api.test',
      fetch: async () =>
        new Response(
          JSON.stringify({
            type: 'about:blank',
            title: 'service unavailable',
            status: 503,
            code: 'not_ready',
          }),
          {
            status: 503,
            headers: { 'content-type': 'application/problem+json' },
          },
        ),
    });
    await expect(client.call('healthReady')).rejects.toMatchObject({
      problem: { code: 'not_ready' },
    });
    await expect(client.call('healthReady')).rejects.toBeInstanceOf(ApiError);
  });
});
