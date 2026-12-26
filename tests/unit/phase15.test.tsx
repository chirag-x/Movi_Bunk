import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { MOCK_MOVIES } from '../../src/data/mockMovies';
import { ADMIN_ROUTE_PATH } from '../../src/lib/adminRoute';
import * as adminService from '../../src/services/adminService';
import * as funnelService from '../../src/services/funnelService';
import * as movieService from '../../src/services/movieService';

describe('Phase 15: Community Banner, Request Modal, Download Badge & Trending Toggle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows Telegram/WhatsApp Join Banner and submits Request a Movie modal on Home', async () => {
    vi.spyOn(movieService, 'fetchMovies').mockResolvedValue(MOCK_MOVIES);
    vi.spyOn(funnelService, 'fetchFunnelSettings').mockResolvedValue({
      step1Seconds: 10,
      step2Seconds: 10,
      step3Seconds: 10,
      step4Seconds: 10,
      telegramUrl: 'https://t.me/movibunk',
      whatsappUrl: 'https://whatsapp.com/channel/movibunk',
    });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ ok: true }, { status: 200 }));

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Join Telegram')).toBeInTheDocument();
    expect(screen.getByText('Join WhatsApp')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Request a movie' }));
    expect(
      screen.getByRole('heading', { name: 'Request a Movie' }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Movie / Series Title *'), {
      target: { value: 'Dune: Part Two' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));

    await waitFor(() => {
      expect(screen.getByText('Request Submitted!')).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/request-movie',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('displays Live Download Counter Badge on MovieDetailPage', async () => {
    vi.spyOn(movieService, 'fetchMovies').mockResolvedValue(MOCK_MOVIES);
    const target = MOCK_MOVIES[0];

    render(
      <MemoryRouter initialEntries={[`/movie/${target.slug}`]}>
        <App />
      </MemoryRouter>,
    );

    const badge = await screen.findByTestId('live-download-badge');
    expect(badge).toHaveTextContent(
      `${target.downloadCount.toLocaleString()}+ Downloads`,
    );
  });

  it('supports 1-click Trending toggle and Movie Requests panel in AdminDashboard', async () => {
    vi.spyOn(adminService, 'checkAdminSession').mockResolvedValueOnce(true);
    vi.spyOn(adminService, 'fetchAdminMovies').mockResolvedValueOnce(
      MOCK_MOVIES,
    );
    vi.spyOn(adminService, 'fetchAdminReports').mockResolvedValueOnce([]);
    vi.spyOn(adminService, 'fetchAdminRequests').mockResolvedValueOnce([
      {
        id: 'req-1',
        title: 'Oppenheimer',
        year: '2023',
        language: 'English',
        createdAt: new Date().toISOString(),
      },
    ]);
    const updateSpy = vi
      .spyOn(adminService, 'updateAdminMovie')
      .mockResolvedValueOnce(MOCK_MOVIES[0]);
    const delReqSpy = vi
      .spyOn(adminService, 'deleteAdminRequest')
      .mockResolvedValueOnce([]);

    render(
      <MemoryRouter initialEntries={[ADMIN_ROUTE_PATH]}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Movie Requests (1)')).toBeInTheDocument();
    expect(screen.getByText('Oppenheimer')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Dismiss request Oppenheimer' }),
    );
    await waitFor(() => {
      expect(delReqSpy).toHaveBeenCalledWith('req-1');
    });

    fireEvent.click(screen.getByRole('button', { name: /^Movies/i }));

    const firstMovie = MOCK_MOVIES[0];
    fireEvent.click(
      screen.getByRole('button', {
        name: `Toggle trending for ${firstMovie.title}`,
      }),
    );
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: firstMovie.id,
          isTrending: !firstMovie.isTrending,
        }),
      );
    });
  });
});
