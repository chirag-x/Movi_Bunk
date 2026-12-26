import { describe, expect, it } from 'vitest';
import { handleMovieOg } from '../../netlify/edge-functions/movie-og';
import { handleAdminLogin } from '../../netlify/functions/admin-login';
import { handleAdminRequests } from '../../netlify/functions/admin-requests';
import { handleAdminSettings } from '../../netlify/functions/admin-settings';
import type { BlobStoreAdapter } from '../../netlify/functions/lib/blobs';
import { handleRequestMovie } from '../../netlify/functions/request-movie';

const TEST_SECRET = 'movibunk-phase15-secret-1234567890';
const TEST_PASS = 'movibunk-admin-pass';

function createMemoryBlobStore(): BlobStoreAdapter {
  const map = new Map<string, unknown>();
  return {
    async get(key: string) {
      return map.has(key) ? map.get(key) : null;
    },
    async setJSON(key: string, value: unknown) {
      map.set(key, structuredClone(value));
    },
  };
}

describe('Phase 15: Movie Requests, Community URLs & Edge OG Previews', () => {
  it('submits a movie request and lets admin list & dismiss it', async () => {
    const store = createMemoryBlobStore();
    const now = 1_700_000_000_000;

    // Missing title returns 400
    const badReq = await handleRequestMovie(
      new Request('https://movibunk.netlify.app/api/request-movie', {
        method: 'POST',
        body: JSON.stringify({ title: '   ' }),
      }),
      store,
    );
    expect(badReq.status).toBe(400);

    // Valid movie request
    const okReq = await handleRequestMovie(
      new Request('https://movibunk.netlify.app/api/request-movie', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Interstellar',
          year: '2014',
          language: 'English',
          notes: '4K IMAX please',
        }),
      }),
      store,
    );
    expect(okReq.status).toBe(200);

    // Unauthenticated admin-requests fails
    const unauth = await handleAdminRequests(
      new Request('https://movibunk.netlify.app/api/admin-requests'),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(unauth.status).toBe(401);

    // Login
    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    const cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    // List requests
    const listRes = await handleAdminRequests(
      new Request('https://movibunk.netlify.app/api/admin-requests', {
        headers: { Cookie: cookie },
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(listRes.status).toBe(200);
    const list = (await listRes.json()) as Array<{ id: string; title: string }>;
    expect(list).toHaveLength(1);
    expect(list[0].title).toBe('Interstellar');

    // Dismiss request
    const delRes = await handleAdminRequests(
      new Request(
        `https://movibunk.netlify.app/api/admin-requests?id=${encodeURIComponent(list[0].id)}`,
        { method: 'DELETE', headers: { Cookie: cookie } },
      ),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(delRes.status).toBe(200);
    const afterDel = (await delRes.json()) as unknown[];
    expect(afterDel).toHaveLength(0);
  });

  it('validates https-only telegramUrl and whatsappUrl in /api/admin-settings', async () => {
    const store = createMemoryBlobStore();
    const now = 1_700_000_000_000;

    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    const cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    const badRes = await handleAdminSettings(
      new Request('https://movibunk.netlify.app/api/admin-settings', {
        method: 'PUT',
        headers: { Cookie: cookie },
        body: JSON.stringify({
          step1Seconds: 10,
          step2Seconds: 10,
          step3Seconds: 10,
          step4Seconds: 10,
          telegramUrl: 'http://t.me/insecure',
        }),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(badRes.status).toBe(400);

    const okRes = await handleAdminSettings(
      new Request('https://movibunk.netlify.app/api/admin-settings', {
        method: 'PUT',
        headers: { Cookie: cookie },
        body: JSON.stringify({
          step1Seconds: 10,
          step2Seconds: 10,
          step3Seconds: 10,
          step4Seconds: 10,
          telegramUrl: 'https://t.me/movibunk',
          whatsappUrl: 'https://whatsapp.com/channel/123',
        }),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(okRes.status).toBe(200);
    const saved = (await okRes.json()) as {
      telegramUrl: string;
      whatsappUrl: string;
    };
    expect(saved.telegramUrl).toBe('https://t.me/movibunk');
    expect(saved.whatsappUrl).toBe('https://whatsapp.com/channel/123');
  });

  it('injects dynamic OpenGraph tags for WhatsApp/Telegram bots in movie-og edge function', async () => {
    const baseHtml =
      '<!doctype html><html><head><title>MoviBunk</title></head><body><div id="root"></div></body></html>';

    const mockFetch = async () =>
      Response.json([
        {
          slug: 'night-of-the-living-dead-1968',
          title: 'Night of the Living Dead',
          releaseYear: 1968,
          synopsis: 'Classic horror film.',
          posterUrl: 'https://cdn.example.com/poster.jpg',
          backdropUrl: 'https://cdn.example.com/backdrop.jpg',
        },
      ]);

    const botRes = await handleMovieOg(
      new Request(
        'https://movibunk.netlify.app/movie/night-of-the-living-dead-1968',
        { headers: { 'User-Agent': 'WhatsApp/2.23.20.0' } },
      ),
      {
        next: async () =>
          new Response(baseHtml, {
            headers: { 'content-type': 'text/html; charset=utf-8' },
          }),
      },
      mockFetch as typeof fetch,
    );

    const html = await botRes.text();
    expect(html).toContain('Night of the Living Dead (1968) — MoviBunk');
    expect(html).toContain('property="og:image" content="https://cdn.example.com/backdrop.jpg"');
    expect(html).toContain('property="og:description" content="Classic horror film."');
  });
});
