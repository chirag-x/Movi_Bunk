import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { MOCK_MOVIES } from '../../src/data/mockMovies';
import { ADMIN_ROUTE_PATH } from '../../src/lib/adminRoute';
import * as adminService from '../../src/services/adminService';

describe('Phase 8: /admin Login, Movie Form & Dashboard UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows login screen when unauthenticated and signs into dashboard', async () => {
    vi.spyOn(adminService, 'checkAdminSession').mockResolvedValueOnce(false);
    vi.spyOn(adminService, 'loginAdmin').mockResolvedValueOnce();
    vi.spyOn(adminService, 'fetchAdminMovies').mockResolvedValueOnce(MOCK_MOVIES);

    render(
      <MemoryRouter initialEntries={[ADMIN_ROUTE_PATH]}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('MoviBunk Admin')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Admin Password'), {
      target: { value: 'my-secret' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Movies/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /^Movies/i }));

    await waitFor(() => {
      expect(screen.getByText(`${MOCK_MOVIES.length} movies in Blobs`)).toBeInTheDocument();
    });
    expect(screen.getByText('Export Catalog JSON')).toBeInTheDocument();
    expect(screen.getByText('Import JSON')).toBeInTheDocument();
  });

  it('opens Add Movie form, auto-generates slug, and publishes movie', async () => {
    vi.spyOn(adminService, 'checkAdminSession').mockResolvedValueOnce(true);
    vi.spyOn(adminService, 'fetchAdminMovies')
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([MOCK_MOVIES[0]]);
    const createSpy = vi
      .spyOn(adminService, 'createAdminMovie')
      .mockResolvedValueOnce(MOCK_MOVIES[0]);

    render(
      <MemoryRouter initialEntries={[ADMIN_ROUTE_PATH]}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Add Movie/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Add Movie/i }));

    fireEvent.change(screen.getByLabelText('Title *'), {
      target: { value: 'Space Odyssey' },
    });
    expect(screen.getByLabelText('Slug (URL) *')).toHaveValue(
      'space-odyssey-2026',
    );

    fireEvent.change(screen.getByLabelText('Synopsis *'), {
      target: { value: 'A public domain space journey.' },
    });
    fireEvent.change(
      screen.getByLabelText('Poster URL (HTTPS ImgBB/Cloudinary) *'),
      { target: { value: 'https://i.ibb.co/poster.jpg' } },
    );
    fireEvent.change(
      screen.getByLabelText(
        'Media & Showcase Images (16:9 HTTPS URLs, one per line) *',
      ),
      { target: { value: 'https://i.ibb.co/s1.jpg\nhttps://i.ibb.co/s2.jpg' } },
    );
    fireEvent.change(screen.getByLabelText('Server 1 Download Link 1'), {
      target: {
        value: 'https://drive.google.com/file/d/DRIVE_FILE_1/view?usp=sharing',
      },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Publish Movie' }));
    });

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/Published! Live on MoviBunk within ~60s/i),
    ).toBeInTheDocument();
  });
});
