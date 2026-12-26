import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { handleAdminLogin } from '../../netlify/functions/admin-login';
import { handleAdminSettings } from '../../netlify/functions/admin-settings';
import type { BlobStoreAdapter } from '../../netlify/functions/lib/blobs';
import { handleGetSettings } from '../../netlify/functions/settings';
import { App } from '../../src/app/App';

const TEST_SECRET = 'movibunk-phase11-secret-1234567890';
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

describe('Phase 11: Trending Carousel, Custom Filter UI & Admin Timer Settings', () => {
  it('renders Trending Now Top-10 carousel and custom dark-mode filter controls without stock <select>', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    const trendingSection = screen.getByRole('region', {
      name: 'Trending Now',
    });
    expect(trendingSection).toBeInTheDocument();
    expect(within(trendingSection).getByText('#1 Trending')).toBeInTheDocument();

    // Open FilterDrawer and verify no native <select> exists
    fireEvent.click(screen.getByRole('button', { name: 'Toggle filters' }));
    const drawer = screen.getByRole('region', { name: 'Multi-filter drawer' });
    expect(drawer.querySelector('select')).toBeNull();

    // Test custom Release Year pill & custom Sort By dropdown
    fireEvent.click(within(drawer).getByRole('button', { name: 'Classic (< 2000)' }));
    fireEvent.click(within(drawer).getByRole('button', { name: 'Sort By' }));
    fireEvent.click(within(drawer).getByRole('option', { name: 'Rating' }));

    expect(screen.getByText('2 titles')).toBeInTheDocument();
  });

  it('allows admin to update Step 1-4 timers and exposes them via /api/settings', async () => {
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

    const putRes = await handleAdminSettings(
      new Request('https://movibunk.netlify.app/api/admin-settings', {
        method: 'PUT',
        headers: { Cookie: cookie },
        body: JSON.stringify({
          step1Seconds: 15,
          step2Seconds: 12,
          step3Seconds: 8,
          step4Seconds: 5,
        }),
      }),
      { store, secret: TEST_SECRET, nowMs: now },
    );
    expect(putRes.status).toBe(200);

    const publicRes = await handleGetSettings(
      new Request('https://movibunk.netlify.app/api/settings'),
      store,
    );
    expect(publicRes.status).toBe(200);
    expect(await publicRes.json()).toMatchObject({
      step1Seconds: 15,
      step2Seconds: 12,
      step3Seconds: 8,
      step4Seconds: 5,
    });
  });
});
