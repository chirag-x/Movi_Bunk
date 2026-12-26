import { describe, expect, it } from 'vitest';
import { handleAdminAds } from '../../netlify/functions/admin-ads';
import { handleAdminLogin } from '../../netlify/functions/admin-login';
import { handleGetAds } from '../../netlify/functions/ads';
import type { BlobStoreAdapter } from '../../netlify/functions/lib/blobs';

const TEST_SECRET = 'movibunk-phase14-secret-1234567890';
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

describe('Phase 14: Ad Monetization Config API', () => {
  it('saves https-only ad settings via /api/admin-ads and serves via /api/ads', async () => {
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

    // Rejects javascript: XSS URL
    const badRes = await handleAdminAds(
      new Request('https://movibunk.netlify.app/api/admin-ads', {
        method: 'PUT',
        headers: { Cookie: cookie },
        body: JSON.stringify({
          popunderUrl: 'javascript:alert(1)',
          popunderCooldownSeconds: 30,
        }),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(badRes.status).toBe(400);

    // Saves valid HTTPS ad config
    const putRes = await handleAdminAds(
      new Request('https://movibunk.netlify.app/api/admin-ads', {
        method: 'PUT',
        headers: { Cookie: cookie },
        body: JSON.stringify({
          popunderUrl: 'https://ads.example.com/pop',
          directLinkUrl: 'https://ads.example.com/direct',
          socialBarScriptUrl: 'https://ads.example.com/social.js',
          popunderCooldownSeconds: 45,
        }),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(putRes.status).toBe(200);

    const publicRes = await handleGetAds(
      new Request('https://movibunk.netlify.app/api/ads'),
      store,
    );
    expect(publicRes.status).toBe(200);
    expect(publicRes.headers.get('Cache-Control')).toBe(
      'public, max-age=60, s-maxage=60',
    );
    expect(await publicRes.json()).toMatchObject({
      adsEnabled: true,
      popunderUrl: 'https://ads.example.com/pop',
      directLinkUrl: 'https://ads.example.com/direct',
      socialBarScriptUrl: 'https://ads.example.com/social.js',
      popunderCooldownSeconds: 45,
    });

    // Saves per-slot banner config
    const slotRes = await handleAdminAds(
      new Request('https://movibunk.netlify.app/api/admin-ads', {
        method: 'PUT',
        headers: { Cookie: cookie },
        body: JSON.stringify({
          adsEnabled: true,
          popunderUrl: 'https://ads.example.com/pop',
          directLinkUrl: '',
          socialBarScriptUrl: '',
          popunderCooldownSeconds: 30,
          slots: {
            'home-mid-native': {
              enabled: true,
              scriptUrl: 'https://ads.example.com/home-banner.js',
            },
            'step1-top-banner': {
              enabled: false,
            },
          },
        }),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(slotRes.status).toBe(200);
    const savedSlots = (await slotRes.json()) as {
      slots: Record<string, { enabled: boolean; scriptUrl?: string }>;
    };
    expect(savedSlots.slots['home-mid-native'].scriptUrl).toBe(
      'https://ads.example.com/home-banner.js',
    );
    expect(savedSlots.slots['step1-top-banner'].enabled).toBe(false);
  });
});
