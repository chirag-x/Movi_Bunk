import { describe, expect, it } from 'vitest';
import { handleAdminLogin } from '../../netlify/functions/admin-login';
import { handleAdminLogout } from '../../netlify/functions/admin-logout';
import { handleAdminMe } from '../../netlify/functions/admin-me';
import { handleAdminMovies } from '../../netlify/functions/admin-movies';
import type { BlobStoreAdapter } from '../../netlify/functions/lib/blobs';
import {
  normalizeDriveUrl,
  ValidationError,
} from '../../netlify/functions/lib/driveUrl';
import type { Movie } from '../../src/types/movie';

const TEST_SECRET = 'movibunk-admin-secret-for-tests-123456';
const TEST_PASS = 'super-secure-admin-pass';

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

describe('Phase 7: Drive URL Normalizer, Admin Auth & CRUD', () => {
  it('normalizes Google Drive share URLs and rejects unsafe schemes', () => {
    expect(
      normalizeDriveUrl(
        'https://drive.google.com/file/d/1AbCDefGhIJkLmNoP/view?usp=sharing',
      ),
    ).toBe('https://drive.google.com/uc?export=download&id=1AbCDefGhIJkLmNoP');

    expect(
      normalizeDriveUrl('https://drive.google.com/open?id=99887766XYZ'),
    ).toBe('https://drive.google.com/uc?export=download&id=99887766XYZ');

    expect(() => normalizeDriveUrl('javascript:alert(1)')).toThrow(
      ValidationError,
    );
    expect(() => normalizeDriveUrl('http://example.com/file.mp4')).toThrow(
      ValidationError,
    );
  });

  it('authenticates admin with HttpOnly cookie and blocks unauthenticated CRUD', async () => {
    const store = createMemoryBlobStore();
    const now = 1_700_000_000_000;

    // Unauthenticated check
    const unauthRes = await handleAdminMovies(
      new Request('https://movibunk.netlify.app/api/admin-movies', {
        method: 'GET',
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(unauthRes.status).toBe(401);

    // Wrong password
    const badLogin = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: 'wrong' }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    expect(badLogin.status).toBe(401);

    // Correct password
    const goodLogin = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    expect(goodLogin.status).toBe(200);
    const setCookie = goodLogin.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('admin_session=');
    expect(setCookie).toContain('HttpOnly');
    const cookiePair = setCookie.split(';')[0];

    // Check /api/admin-me
    const meRes = await handleAdminMe(
      new Request('https://movibunk.netlify.app/api/admin-me', {
        method: 'GET',
        headers: { Cookie: cookiePair },
      }),
      { secret: TEST_SECRET, nowMs: now + 1000 },
    );
    expect(meRes.status).toBe(200);

    // Logout clears cookie
    const logoutRes = await handleAdminLogout(
      new Request('https://movibunk.netlify.app/api/admin-logout', {
        method: 'POST',
      }),
    );
    expect(logoutRes.headers.get('Set-Cookie')).toContain('Max-Age=0');
  });

  it('creates, validates unique slug, updates, deletes, and imports catalog JSON', async () => {
    const store = createMemoryBlobStore();
    const now = 1_700_000_000_000;

    const loginRes = await handleAdminLogin(
      new Request('https://movibunk.netlify.app/api/admin-login', {
        method: 'POST',
        body: JSON.stringify({ password: TEST_PASS }),
      }),
      { expectedPassword: TEST_PASS, secret: TEST_SECRET, nowMs: now, skipDelay: true },
    );
    const cookiePair = (loginRes.headers.get('Set-Cookie') ?? '').split(';')[0];

    const newMoviePayload = {
      title: 'Public Domain Classic',
      releaseYear: 1965,
      rating: 7.7,
      runtimeMinutes: 88,
      synopsis: 'Classic film.',
      categories: ['hollywood', 'drama'],
      languages: ['english'],
      isTrending: true,
      posterUrl: 'https://i.ibb.co/poster.jpg',
      backdropUrl: 'https://i.ibb.co/backdrop.jpg',
      screenshots: ['https://i.ibb.co/s1.jpg', 'https://i.ibb.co/s2.jpg'],
      downloads: [
        {
          quality: '1080p',
          size: '1.4 GB',
          format: 'MP4',
          mirrors: [
            'https://drive.google.com/file/d/DRIVE_ID_ONE/view?usp=sharing',
            'https://drive.google.com/file/d/DRIVE_ID_TWO/view?usp=sharing',
          ],
        },
      ],
    };

    // Create
    const createRes = await handleAdminMovies(
      new Request('https://movibunk.netlify.app/api/admin-movies', {
        method: 'POST',
        headers: { Cookie: cookiePair },
        body: JSON.stringify(newMoviePayload),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as Movie;
    expect(created.slug).toBe('public-domain-classic-1965');
    expect(created.downloads[0].mirrors?.[0]).toBe(
      'https://drive.google.com/uc?export=download&id=DRIVE_ID_ONE',
    );

    // Duplicate slug -> 409
    const dupRes = await handleAdminMovies(
      new Request('https://movibunk.netlify.app/api/admin-movies', {
        method: 'POST',
        headers: { Cookie: cookiePair },
        body: JSON.stringify(newMoviePayload),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(dupRes.status).toBe(409);

    // Update
    const updateRes = await handleAdminMovies(
      new Request('https://movibunk.netlify.app/api/admin-movies', {
        method: 'PUT',
        headers: { Cookie: cookiePair },
        body: JSON.stringify({ ...created, title: 'Updated Classic' }),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(updateRes.status).toBe(200);
    const updated = (await updateRes.json()) as Movie;
    expect(updated.title).toBe('Updated Classic');

    // Delete
    const delRes = await handleAdminMovies(
      new Request(
        `https://movibunk.netlify.app/api/admin-movies?id=${created.id}`,
        {
          method: 'DELETE',
          headers: { Cookie: cookiePair },
        },
      ),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(delRes.status).toBe(200);

    // Import JSON
    const importRes = await handleAdminMovies(
      new Request('https://movibunk.netlify.app/api/admin-movies?action=import', {
        method: 'POST',
        headers: { Cookie: cookiePair },
        body: JSON.stringify([newMoviePayload]),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(importRes.status).toBe(200);
    expect(await importRes.json()).toEqual({ count: 1 });
  });
});
