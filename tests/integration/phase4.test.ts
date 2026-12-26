import { describe, expect, it } from 'vitest';
import healthHandler from '../../netlify/functions/health';
import {
  getCatalog,
  getDownloadCount,
  incrementDownloadCount,
  saveCatalog,
  type BlobStoreAdapter,
} from '../../netlify/functions/lib/blobs';
import { handleGetMovies } from '../../netlify/functions/movies';
import type { Movie } from '../../src/types/movie';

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
  id: 'mov-test-1',
  title: 'Test Public Domain Film',
  slug: 'test-public-domain-film',
  releaseYear: 2025,
  rating: 8.1,
  runtimeMinutes: 100,
  synopsis: 'Test synopsis.',
  categories: ['hollywood', 'sci-fi'],
  languages: ['english'],
  isTrending: true,
  posterUrl: 'https://example.com/poster.jpg',
  backdropUrl: 'https://example.com/backdrop.jpg',
  screenshots: [
    'https://example.com/1.jpg',
    'https://example.com/2.jpg',
    'https://example.com/3.jpg',
    'https://example.com/4.jpg',
  ],
  downloads: [
    {
      quality: '1080p',
      size: '1.5 GB',
      format: 'MKV',
      mirrors: [
        'https://drive.google.com/uc?export=download&id=SECRET_DRIVE_A',
        'https://drive.google.com/uc?export=download&id=SECRET_DRIVE_B',
      ],
    },
  ],
  downloadCount: 0,
  createdAt: '2026-12-26T00:00:00Z',
};

describe('Phase 4: Netlify Blobs & /api/movies Integration', () => {
  it('separates download counts from catalog.json without overwriting catalog', async () => {
    const store = createMemoryBlobStore();
    await saveCatalog([SAMPLE_MOVIE], store);

    expect(await getDownloadCount(SAMPLE_MOVIE.id, store)).toBe(0);
    expect(await incrementDownloadCount(SAMPLE_MOVIE.id, store)).toBe(1);
    expect(await incrementDownloadCount(SAMPLE_MOVIE.id, store)).toBe(2);

    const storedCatalog = await getCatalog(store);
    expect(storedCatalog).toHaveLength(1);
    expect(storedCatalog[0].downloads[0].mirrors?.[0]).toContain(
      'SECRET_DRIVE_A',
    );
  });

  it('GET /api/movies returns 60s cache headers, merges counts, and strips mirror URLs', async () => {
    const store = createMemoryBlobStore();
    await saveCatalog([SAMPLE_MOVIE], store);
    await incrementDownloadCount(SAMPLE_MOVIE.id, store);

    const res = await handleGetMovies(
      new Request('https://movibunk.netlify.app/api/movies', { method: 'GET' }),
      store,
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=60, s-maxage=60',
    );

    const bodyText = await res.text();
    expect(bodyText).not.toContain('SECRET_DRIVE_A');
    expect(bodyText).not.toContain('SECRET_DRIVE_B');

    const parsed = JSON.parse(bodyText) as Movie[];
    expect(parsed).toHaveLength(1);
    expect(parsed[0].downloadCount).toBe(1);
    expect(parsed[0].downloads[0].mirrors).toBeUndefined();
  });

  it('rejects non-GET requests on /api/movies with 405', async () => {
    const store = createMemoryBlobStore();
    const res = await handleGetMovies(
      new Request('https://movibunk.netlify.app/api/movies', {
        method: 'POST',
      }),
      store,
    );
    expect(res.status).toBe(405);
  });

  it('GET /api/health returns ok: true for MoviBunk', async () => {
    const res = await healthHandler(
      new Request('https://movibunk.netlify.app/api/health', { method: 'GET' }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, service: 'MoviBunk' });
  });
});
