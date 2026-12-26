import { describe, expect, it } from 'vitest';
import { handleFunnelComplete } from '../../netlify/functions/funnel-complete';
import { handleFunnelMirror } from '../../netlify/functions/funnel-mirror';
import { handleFunnelStart } from '../../netlify/functions/funnel-start';
import { handleFunnelStep } from '../../netlify/functions/funnel-step';
import {
  getDownloadCount,
  saveCatalog,
  saveFunnelSettings,
  type BlobStoreAdapter,
} from '../../netlify/functions/lib/blobs';
import {
  signFunnelToken,
  TokenError,
  verifyFunnelToken,
} from '../../netlify/functions/lib/tokens';
import type { Movie } from '../../src/types/movie';

const TEST_SECRET = 'movibunk-super-secret-key-for-tests-123456';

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

const SAMPLE_MOVIE: Movie = {
  id: 'mov-funnel-1',
  title: 'Funnel Test Film',
  slug: 'funnel-test-film',
  releaseYear: 2025,
  rating: 8.0,
  runtimeMinutes: 95,
  synopsis: 'Test film for 4-step funnel.',
  categories: ['hollywood', 'action'],
  languages: ['english'],
  isTrending: true,
  posterUrl: 'https://example.com/p.jpg',
  backdropUrl: 'https://example.com/b.jpg',
  screenshots: [
    'https://example.com/1.jpg',
    'https://example.com/2.jpg',
    'https://example.com/3.jpg',
    'https://example.com/4.jpg',
  ],
  downloads: [
    {
      quality: '1080p',
      size: '1.8 GB',
      format: 'MKV',
      mirrors: [
        'https://drive.google.com/uc?export=download&id=DRIVE_A_ID',
        'https://drive.google.com/uc?export=download&id=DRIVE_B_ID',
      ],
    },
  ],
  downloadCount: 0,
  createdAt: '2026-12-26T00:00:00Z',
};

describe('Phase 5 & 11: Funnel Tokens & Configurable 4-Step Backend', () => {
  it('rejects tampered or expired HMAC tokens', () => {
    const now = 1_700_000_000_000;
    const token = signFunnelToken(
      { movieId: 'mov-funnel-1', quality: '1080p', step: 1 },
      TEST_SECRET,
      now,
    );

    const decoded = verifyFunnelToken(token, TEST_SECRET, now + 1000);
    expect(decoded.movieId).toBe('mov-funnel-1');

    const tampered = `${token.slice(0, -1)}X`;
    expect(() => verifyFunnelToken(tampered, TEST_SECRET, now + 1000)).toThrow(
      TokenError,
    );

    expect(() =>
      verifyFunnelToken(token, TEST_SECRET, now + 16 * 60 * 1000),
    ).toThrow(TokenError);
  });

  it('enforces admin-configured timers on all 4 steps and blocks step skipping', async () => {
    const store = createMemoryBlobStore();
    await saveCatalog([SAMPLE_MOVIE], store);
    await saveFunnelSettings(
      { step1Seconds: 12, step2Seconds: 8, step3Seconds: 5, step4Seconds: 7 },
      store,
    );
    const t0 = 1_700_000_000_000;

    // Start -> Step 1 token
    const startRes = await handleFunnelStart(
      new Request('https://movibunk.netlify.app/api/funnel-start', {
        method: 'POST',
        body: JSON.stringify({ movieId: SAMPLE_MOVIE.id, quality: '1080p' }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 },
    );
    const { token: step1Token } = (await startRes.json()) as { token: string };

    // Attempt skip to Step 4 -> 403
    const skipRes = await handleFunnelComplete(
      new Request('https://movibunk.netlify.app/api/funnel-complete', {
        method: 'POST',
        body: JSON.stringify({ token: step1Token }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 + 30000 },
    );
    expect(skipRes.status).toBe(403);

    // Step 1 -> 2 too early (5s < 12s) -> 400
    const early1 = await handleFunnelStep(
      new Request('https://movibunk.netlify.app/api/funnel-step', {
        method: 'POST',
        body: JSON.stringify({ token: step1Token, targetStep: 2 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t0 + 5000 },
    );
    expect(early1.status).toBe(400);

    // Step 1 -> 2 after 12s -> 200
    const t1 = t0 + 12000;
    const ok1 = await handleFunnelStep(
      new Request('https://movibunk.netlify.app/api/funnel-step', {
        method: 'POST',
        body: JSON.stringify({ token: step1Token, targetStep: 2 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t1 },
    );
    expect(ok1.status).toBe(200);
    const { token: step2Token } = (await ok1.json()) as { token: string };

    // Step 2 -> 3 after 8s -> 200
    const t2 = t1 + 8000;
    const ok2 = await handleFunnelStep(
      new Request('https://movibunk.netlify.app/api/funnel-step', {
        method: 'POST',
        body: JSON.stringify({ token: step2Token, targetStep: 3 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t2 },
    );
    expect(ok2.status).toBe(200);
    const { token: step3Token } = (await ok2.json()) as { token: string };

    // Step 3 -> 4 (select Server 2) after 5s -> 200
    const t3 = t2 + 5000;
    const ok3 = await handleFunnelMirror(
      new Request('https://movibunk.netlify.app/api/funnel-mirror', {
        method: 'POST',
        body: JSON.stringify({ token: step3Token, mirrorIndex: 1 }),
      }),
      { store, secret: TEST_SECRET, nowMs: t3 },
    );
    expect(ok3.status).toBe(200);
    const { token: step4Token } = (await ok3.json()) as { token: string };

    // Step 4 complete after 7s -> 200
    const t4 = t3 + 7000;
    const completeRes = await handleFunnelComplete(
      new Request('https://movibunk.netlify.app/api/funnel-complete', {
        method: 'POST',
        body: JSON.stringify({ token: step4Token }),
      }),
      { store, secret: TEST_SECRET, nowMs: t4 },
    );
    expect(completeRes.status).toBe(200);
    const finalData = (await completeRes.json()) as {
      downloadUrl: string;
      mirrorLabel: string;
    };
    expect(finalData.downloadUrl).toBe(
      'https://drive.google.com/uc?export=download&id=DRIVE_B_ID',
    );
    expect(finalData.mirrorLabel).toBe('Server 2 (Backup)');
    expect(await getDownloadCount(SAMPLE_MOVIE.id, store)).toBe(1);
  });
});
