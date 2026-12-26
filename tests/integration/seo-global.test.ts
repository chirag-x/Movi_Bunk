import { describe, expect, it } from 'vitest';
import { handleMovieOg, isSeoBot } from '../../netlify/edge-functions/movie-og';
import {
  saveCatalog,
  type BlobStoreAdapter,
} from '../../netlify/functions/lib/blobs';
import { handleRobots } from '../../netlify/functions/robots';
import { handleSitemap } from '../../netlify/functions/sitemap';
import { MOCK_MOVIES } from '../../src/data/mockMovies';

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

describe('Global SEO Backend & Edge Rendering', () => {
  it('serves dynamic robots.txt blocking funnel and admin paths', async () => {
    const res = await handleRobots(
      new Request('https://movibunk.netlify.app/robots.txt'),
    );
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('Allow: /');
    expect(body).toContain('Disallow: /dl/');
    expect(body).toContain('Disallow: /mb-portal-9x7k');
    expect(body).toContain('Sitemap: https://movibunk.netlify.app/sitemap.xml');
  });

  it('includes Google Image Sitemap tags in sitemap.xml', async () => {
    const store = createMemoryBlobStore();
    await saveCatalog([MOCK_MOVIES[0]], store);

    const res = await handleSitemap(
      new Request('https://movibunk.netlify.app/sitemap.xml'),
      store,
    );
    const xml = await res.text();
    expect(xml).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
    expect(xml).toContain('<image:image>');
    expect(xml).toContain(MOCK_MOVIES[0].posterUrl);
  });

  it('detects global search bots and injects ItemList + Movie JSON-LD via Edge Function', async () => {
    expect(isSeoBot('Googlebot/2.1 (+http://www.google.com/bot.html)')).toBe(true);
    expect(isSeoBot('Mozilla/5.0 (compatible; Bingbot/2.0)')).toBe(true);
    expect(isSeoBot('DuckDuckBot/1.1')).toBe(true);
    expect(isSeoBot('Mozilla/5.0 Chrome/122.0.0.0')).toBe(false);

    const baseHtml =
      '<!doctype html><html><head><title>MoviBunk</title><link rel="canonical" href="https://movibunk.netlify.app/" /></head><body><div id="root"></div></body></html>';

    const mockFetch = async () => Response.json([MOCK_MOVIES[0]]);

    const homeRes = await handleMovieOg(
      new Request('https://movibunk.netlify.app/', {
        headers: { 'User-Agent': 'Googlebot/2.1' },
      }),
      {
        next: async () =>
          new Response(baseHtml, {
            headers: { 'content-type': 'text/html; charset=utf-8' },
          }),
      },
      mockFetch as typeof fetch,
    );
    const homeHtml = await homeRes.text();
    expect(homeHtml).toContain('"@type":"ItemList"');
    expect(homeHtml).toContain(`/movie/${MOCK_MOVIES[0].slug}`);

    const movieRes = await handleMovieOg(
      new Request(
        `https://movibunk.netlify.app/movie/${MOCK_MOVIES[0].slug}`,
        { headers: { 'User-Agent': 'Bingbot/2.0' } },
      ),
      {
        next: async () =>
          new Response(baseHtml, {
            headers: { 'content-type': 'text/html; charset=utf-8' },
          }),
      },
      mockFetch as typeof fetch,
    );
    const movieHtml = await movieRes.text();
    expect(movieHtml).toContain('"@type":"Movie"');
    expect(movieHtml).toContain('"@type":"BreadcrumbList"');
    expect(movieHtml).toContain(
      `<link rel="canonical" href="https://movibunk.netlify.app/movie/${MOCK_MOVIES[0].slug}" />`,
    );
  });
});
