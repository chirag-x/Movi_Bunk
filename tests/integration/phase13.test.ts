import { describe, expect, it } from 'vitest';
import { handleAdminLogin } from '../../netlify/functions/admin-login';
import { handleAdminReports } from '../../netlify/functions/admin-reports';
import { handleAdminTmdb } from '../../netlify/functions/admin-tmdb';
import {
  saveCatalog,
  type BlobStoreAdapter,
} from '../../netlify/functions/lib/blobs';
import { handleReportLink } from '../../netlify/functions/report-link';
import { handleSitemap } from '../../netlify/functions/sitemap';
import { MOCK_MOVIES } from '../../src/data/mockMovies';

const TEST_SECRET = 'movibunk-phase13-secret-1234567890';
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

describe('Phase 13: Reports, Sitemap.xml & TMDB API', () => {
  it('stores and resolves broken link reports', async () => {
    const store = createMemoryBlobStore();
    const now = 1_700_000_000_000;

    const reportRes = await handleReportLink(
      new Request('https://movibunk.netlify.app/api/report-link', {
        method: 'POST',
        body: JSON.stringify({
          movieId: 'mov-1',
          slug: 'test-movie',
          title: 'Test Movie',
        }),
      }),
      store,
    );
    expect(reportRes.status).toBe(200);

    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    const cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    const listRes = await handleAdminReports(
      new Request('https://movibunk.netlify.app/api/admin-reports', {
        method: 'GET',
        headers: { Cookie: cookie },
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(listRes.status).toBe(200);
    const reports = (await listRes.json()) as { movieId: string; count: number }[];
    expect(reports).toHaveLength(1);
    expect(reports[0].count).toBe(1);

    const delRes = await handleAdminReports(
      new Request('https://movibunk.netlify.app/api/admin-reports?movieId=mov-1', {
        method: 'DELETE',
        headers: { Cookie: cookie },
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toEqual([]);
  });

  it('generates valid XML sitemap.xml from catalog', async () => {
    const store = createMemoryBlobStore();
    await saveCatalog([MOCK_MOVIES[0]], store);

    const res = await handleSitemap(
      new Request('https://movibunk.netlify.app/sitemap.xml'),
      store,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/xml');
    const xml = await res.text();
    expect(xml).toContain('https://movibunk.netlify.app/</loc>');
    expect(xml).toContain(
      `https://movibunk.netlify.app/movie/${MOCK_MOVIES[0].slug}</loc>`,
    );
  });

  it('fetches and maps TMDB movie details when TMDB_API_KEY is configured', async () => {
    const now = 1_700_000_000_000;
    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    const cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    const mockFetcher = async () =>
      new Response(
        JSON.stringify({
          title: 'Inception',
          release_date: '2010-07-16',
          vote_average: 8.36,
          runtime: 148,
          overview: 'Dream heist.',
          poster_path: '/poster.jpg',
          backdrop_path: '/backdrop.jpg',
          original_language: 'en',
          genres: [{ name: 'Action' }, { name: 'Science Fiction' }],
          credits: {
            cast: [{ name: 'Leonardo DiCaprio' }],
            crew: [{ job: 'Director', name: 'Christopher Nolan' }],
          },
          images: {
            backdrops: [
              { file_path: '/b1.jpg' },
              { file_path: '/b2.jpg' },
            ],
          },
          videos: {
            results: [
              { site: 'YouTube', type: 'Trailer', key: 'YoHD9XEInc0' },
            ],
          },
        }),
        { status: 200 },
      );

    const res = await handleAdminTmdb(
      new Request('https://movibunk.netlify.app/api/admin-tmdb?id=27205', {
        method: 'GET',
        headers: { Cookie: cookie },
      }),
      {
        secret: TEST_SECRET,
        tmdbApiKey: 'fake-tmdb-key',
        fetcher: mockFetcher as unknown as typeof fetch,
        nowMs: now,
      },
    );

    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      title: string;
      releaseYear: number;
      director: string;
      categories: string[];
      trailerUrl: string;
      screenshots: string[];
    };
    expect(data.title).toBe('Inception');
    expect(data.releaseYear).toBe(2010);
    expect(data.director).toBe('Christopher Nolan');
    expect(data.categories).toContain('sci-fi');
    expect(data.trailerUrl).toBe('https://www.youtube.com/watch?v=YoHD9XEInc0');
    expect(data.screenshots).toEqual([
      'https://image.tmdb.org/t/p/w1280/b1.jpg',
      'https://image.tmdb.org/t/p/w1280/b2.jpg',
    ]);
  });

  it('fetches movie details via IMDb ID or IMDb URL', async () => {
    const now = 1_700_000_000_000;
    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    const cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    const mockFetcher = async (url: string) => {
      if (url.includes('/find/tt1375666')) {
        return new Response(
          JSON.stringify({ movie_results: [{ id: 27205 }] }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          title: 'Inception',
          release_date: '2010-07-16',
          vote_average: 8.4,
          runtime: 148,
          overview: 'Dream heist.',
          original_language: 'en',
          genres: [{ name: 'Action' }],
        }),
        { status: 200 },
      );
    };

    const res = await handleAdminTmdb(
      new Request(
        'https://movibunk.netlify.app/api/admin-tmdb?id=https%3A%2F%2Fwww.imdb.com%2Ftitle%2Ftt1375666%2F',
        { method: 'GET', headers: { Cookie: cookie } },
      ),
      {
        secret: TEST_SECRET,
        tmdbApiKey: 'fake-tmdb-key',
        fetcher: mockFetcher as unknown as typeof fetch,
        nowMs: now,
      },
    );

    expect(res.status).toBe(200);
    const data = (await res.json()) as { title: string; releaseYear: number };
    expect(data.title).toBe('Inception');
    expect(data.releaseYear).toBe(2010);
  });

  it('fetches movie details from IMDb suggestion CDN with zero API keys', async () => {
    const now = 1_700_000_000_000;
    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    const cookie = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    const mockFetcher = async () =>
      new Response(
        JSON.stringify({
          d: [
            {
              id: 'tt12042730',
              l: 'Project Hail Mary',
              y: 2026,
              s: 'Ryan Gosling, Sandra Hüller',
              i: {
                imageUrl: 'https://m.media-amazon.com/images/phm.jpg',
              },
            },
          ],
        }),
        { status: 200 },
      );

    const res = await handleAdminTmdb(
      new Request('https://movibunk.netlify.app/api/admin-tmdb?id=tt12042730', {
        method: 'GET',
        headers: { Cookie: cookie },
      }),
      {
        secret: TEST_SECRET,
        fetcher: mockFetcher as unknown as typeof fetch,
        nowMs: now,
      },
    );

    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      title: string;
      releaseYear: number;
      cast: string[];
      posterUrl: string;
    };
    expect(data.title).toBe('Project Hail Mary');
    expect(data.releaseYear).toBe(2026);
    expect(data.cast).toEqual(['Ryan Gosling', 'Sandra Hüller']);
    expect(data.posterUrl).toBe('https://m.media-amazon.com/images/phm.jpg');
  });
});
