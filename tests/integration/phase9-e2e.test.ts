import { describe, expect, it } from 'vitest';
import { handleAdminLogin } from '../../netlify/functions/admin-login';
import { handleAdminMovies } from '../../netlify/functions/admin-movies';
import { handleFunnelComplete } from '../../netlify/functions/funnel-complete';
import { handleFunnelMirror } from '../../netlify/functions/funnel-mirror';
import { handleFunnelStart } from '../../netlify/functions/funnel-start';
import { handleFunnelStep } from '../../netlify/functions/funnel-step';
import {
  saveFunnelSettings,
  type BlobStoreAdapter,
} from '../../netlify/functions/lib/blobs';
import { handleGetMovies } from '../../netlify/functions/movies';
import type { Movie } from '../../src/types/movie';

const TEST_SECRET = 'movibunk-e2e-secret-key-9876543210';
const TEST_PASS = 'movibunk-admin-password';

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

describe('Phase 9 & 11: End-to-End MoviBunk Lifecycle', () => {
  it('completes full Admin Publish -> Public Catalog -> 4-Step Funnel -> Count Increment flow', async () => {
    const store = createMemoryBlobStore();
    await saveFunnelSettings(
      { step1Seconds: 5, step2Seconds: 5, step3Seconds: 5, step4Seconds: 5 },
      store,
    );
    const t0 = 1_700_000_000_000;

    // 1. Admin logs in
    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: t0, skipDelay: true },
    );
    expect(loginRes.status).toBe(200);
    const cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    // 2. Admin publishes movie
    const createRes = await handleAdminMovies(
      new Request('https://movibunk.netlify.app/api/admin-movies', {
        method: 'POST',
        headers: { Cookie: cookie },
        body: JSON.stringify({
          title: 'MoviBunk E2E Film',
          releaseYear: 2026,
          rating: 8.5,
          runtimeMinutes: 120,
          synopsis: 'End to end test movie.',
          categories: ['hollywood', 'sci-fi'],
          languages: ['english', 'hindi'],
          isTrending: true,
          posterUrl: 'https://i.ibb.co/e2e-poster.jpg',
          backdropUrl: 'https://i.ibb.co/e2e-backdrop.jpg',
          screenshots: [
            'https://i.ibb.co/e2e-1.jpg',
            'https://i.ibb.co/e2e-2.jpg',
            'https://i.ibb.co/e2e-3.jpg',
            'https://i.ibb.co/e2e-4.jpg',
          ],
          downloads: [
            {
              quality: '1080p',
              size: '2.2 GB',
              format: 'MKV',
              mirrors: [
                'https://drive.google.com/file/d/E2E_DRIVE_A/view?usp=sharing',
                'https://drive.google.com/file/d/E2E_DRIVE_B/view?usp=sharing',
              ],
            },
          ],
        }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 },
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as Movie;

    // 3. Public visitor loads GET /api/movies
    const publicRes1 = await handleGetMovies(
      new Request('https://movibunk.netlify.app/api/movies'),
      store,
    );
    expect(publicRes1.status).toBe(200);
    const publicText = await publicRes1.text();
    expect(publicText).not.toContain('E2E_DRIVE_A');
    expect(publicText).not.toContain('E2E_DRIVE_B');

    // 4. Start -> Step 1 -> Step 2 -> Step 3 -> Step 4
    const startRes = await handleFunnelStart(
      new Request('https://movibunk.netlify.app/api/funnel-start', {
        method: 'POST',
        body: JSON.stringify({ movieId: created.id, quality: '1080p' }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 + 1000 },
    );
    const { token: s1 } = (await startRes.json()) as { token: string };

    const step2Res = await handleFunnelStep(
      new Request('https://movibunk.netlify.app/api/funnel-step', {
        method: 'POST',
        body: JSON.stringify({ token: s1, targetStep: 2 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 + 6000 },
    );
    const { token: s2 } = (await step2Res.json()) as { token: string };

    const step3Res = await handleFunnelStep(
      new Request('https://movibunk.netlify.app/api/funnel-step', {
        method: 'POST',
        body: JSON.stringify({ token: s2, targetStep: 3 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 + 11000 },
    );
    const { token: s3 } = (await step3Res.json()) as { token: string };

    const mirrorRes = await handleFunnelMirror(
      new Request('https://movibunk.netlify.app/api/funnel-mirror', {
        method: 'POST',
        body: JSON.stringify({ token: s3, mirrorIndex: 1 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 + 16000 },
    );
    const { token: s4 } = (await mirrorRes.json()) as { token: string };

    const completeRes = await handleFunnelComplete(
      new Request('https://movibunk.netlify.app/api/funnel-complete', {
        method: 'POST',
        body: JSON.stringify({ token: s4 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 + 21000 },
    );
    expect(completeRes.status).toBe(200);
    const completeData = (await completeRes.json()) as { downloadUrl: string };
    expect(completeData.downloadUrl).toBe(
      'https://drive.google.com/uc?export=download&id=E2E_DRIVE_B',
    );

    // 5. Public catalog now reflects downloadCount === 1
    const publicRes2 = await handleGetMovies(
      new Request('https://movibunk.netlify.app/api/movies'),
      store,
    );
    const updatedPublic = (await publicRes2.json()) as Movie[];
    expect(updatedPublic[0].downloadCount).toBe(1);
  });
});
