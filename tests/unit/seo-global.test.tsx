import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { MOCK_MOVIES } from '../../src/data/mockMovies';
import { ADMIN_ROUTE_PATH } from '../../src/lib/adminRoute';
import * as adminService from '../../src/services/adminService';
import * as movieService from '../../src/services/movieService';

describe('Global Client SEO: JSON-LD, Canonical, SearchAction & NoIndex', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document
      .querySelectorAll('script[data-seo-ld="dynamic"]')
      .forEach((el) => el.remove());
  });

  it('supports ?q= SearchAction URL query on HomePage', async () => {
    const target = MOCK_MOVIES[0];
    vi.spyOn(movieService, 'fetchMovies').mockResolvedValue(MOCK_MOVIES);

    render(
      <MemoryRouter initialEntries={[`/?q=${encodeURIComponent(target.title)}`]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Search & Filter Results')).toBeInTheDocument();
    expect(screen.getByText(target.title)).toBeInTheDocument();
  });

  it('injects Schema.org Movie JSON-LD and canonical URL on MovieDetailPage', async () => {
    const target = MOCK_MOVIES[0];
    vi.spyOn(movieService, 'fetchMovies').mockResolvedValue(MOCK_MOVIES);

    render(
      <MemoryRouter initialEntries={[`/movie/${target.slug}`]}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: target.title });

    const ldScript = document.querySelector<HTMLScriptElement>(
      'script[data-seo-ld="dynamic"]',
    );
    expect(ldScript).not.toBeNull();
    expect(ldScript?.textContent).toContain('"@type":"Movie"');
    expect(ldScript?.textContent).toContain(target.title);

    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    expect(canonical?.getAttribute('href')).toContain(`/movie/${target.slug}`);
  });

  it('marks admin portal as noindex, nofollow', async () => {
    vi.spyOn(adminService, 'checkAdminSession').mockResolvedValueOnce(false);

    render(
      <MemoryRouter initialEntries={[ADMIN_ROUTE_PATH]}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      const robots = document.querySelector<HTMLMetaElement>(
        'meta[name="robots"]',
      );
      expect(robots?.getAttribute('content')).toBe('noindex, nofollow');
    });
  });
});
