import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { MOCK_MOVIES } from '../../src/data/mockMovies';
import { ADMIN_ROUTE_PATH } from '../../src/lib/adminRoute';
import * as adminService from '../../src/services/adminService';

describe('Phase 13: HowToDownloadModal, / Shortcut, Recently Viewed, Share & Admin Power Tools', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('opens How to Download modal from Navbar and Footer and closes on Escape', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    // Navbar button
    fireEvent.click(screen.getByRole('button', { name: 'How to download' }));
    expect(
      screen.getByRole('dialog', { name: 'How to Download Guide' }),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'How to Download Guide' }),
    ).not.toBeInTheDocument();

    // Footer button
    fireEvent.click(screen.getByRole('button', { name: 'How to Download' }));
    expect(
      screen.getByRole('dialog', { name: 'How to Download Guide' }),
    ).toBeInTheDocument();
  });

  it('focuses search input when pressing / shortcut', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    const searchInput = screen.getByLabelText('Search movies');
    expect(document.activeElement).not.toBe(searchInput);

    fireEvent.keyDown(window, { key: '/' });
    expect(document.activeElement).toBe(searchInput);
  });

  it('updates document.title, records Recently Viewed, and shows it on HomePage', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/movie/tears-of-steel-2012']}>
        <App />
      </MemoryRouter>,
    );

    expect(document.title).toBe('Tears of Steel (2012) — MoviBunk');
    unmount();

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('region', { name: 'Recently Viewed' }),
    ).toBeInTheDocument();
  });

  it('supports TMDB Auto-Fill, Clone Movie, and 7-day backup reminder in Admin', async () => {
    vi.spyOn(adminService, 'checkAdminSession').mockResolvedValueOnce(true);
    vi.spyOn(adminService, 'fetchAdminMovies').mockResolvedValueOnce([
      MOCK_MOVIES[0],
    ]);
    vi.spyOn(adminService, 'fetchAdminReports').mockResolvedValueOnce([
      {
        movieId: MOCK_MOVIES[0].id,
        slug: MOCK_MOVIES[0].slug,
        title: MOCK_MOVIES[0].title,
        count: 2,
        lastReportedAt: '2026-12-26T00:00:00Z',
      },
    ]);
    vi.spyOn(adminService, 'fetchTmdbMovie').mockResolvedValueOnce({
      title: 'Inception',
      releaseYear: 2010,
      rating: 8.4,
      runtimeMinutes: 148,
      synopsis: 'A thief steals corporate secrets through dream-sharing.',
      director: 'Christopher Nolan',
      cast: ['Leonardo DiCaprio'],
      posterUrl: 'https://image.tmdb.org/t/p/w500/poster.jpg',
      backdropUrl: 'https://image.tmdb.org/t/p/w1280/backdrop.jpg',
      categories: ['hollywood', 'sci-fi'],
      languages: ['english'],
    });

    render(
      <MemoryRouter initialEntries={[ADMIN_ROUTE_PATH]}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/over 7 days since your last backup/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Movies/i }));

    await waitFor(() => {
      expect(screen.getByText(/Reported \(2\)/i)).toBeInTheDocument();
    });

    // Clone movie opens form pre-filled with (Copy)
    fireEvent.click(
      screen.getByRole('button', { name: `Clone ${MOCK_MOVIES[0].title}` }),
    );
    expect(screen.getByLabelText('Title *')).toHaveValue(
      `${MOCK_MOVIES[0].title} (Copy)`,
    );

    // IMDb / TMDB Auto-Fill populates form
    fireEvent.change(
      screen.getByLabelText('IMDb / TMDB Auto-Fill (ID or URL)'),
      { target: { value: 'tt1375666' } },
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Auto-Fill' }));
    });
    expect(screen.getByLabelText('Title *')).toHaveValue('Inception');
    expect(screen.getByAltText('Poster preview')).toBeInTheDocument();
  });
});
