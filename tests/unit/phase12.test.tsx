import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeImageUrl } from '../../netlify/functions/lib/driveUrl';
import { App } from '../../src/app/App';
import { ADMIN_ROUTE_PATH } from '../../src/lib/adminRoute';
import * as adminService from '../../src/services/adminService';
import * as funnelService from '../../src/services/funnelService';

function makeDisplayToken(payload: object): string {
  const b64 = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${b64}.sig`;
}

describe('Phase 12: Secret Admin Route, HeroSpotlight, Footer & Funnel Trust UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('blocks /admin with 404 and serves admin login at secret ADMIN_ROUTE_PATH', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
    unmount();

    vi.spyOn(adminService, 'checkAdminSession').mockResolvedValueOnce(false);
    render(
      <MemoryRouter initialEntries={[ADMIN_ROUTE_PATH]}>
        <App />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('MoviBunk Admin')).toBeInTheDocument();
    });
  });

  it('renders auto-scrolling Top-10 Trending spotlight with manual Next/Prev controls and Footer', () => {
    vi.useFakeTimers();

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('region', { name: 'Trending Now' }),
    ).toBeInTheDocument();
    expect(screen.getByText('#1 Trending')).toBeInTheDocument();

    // Auto-scrolls after 5 seconds to #2 Trending
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('#2 Trending')).toBeInTheDocument();

    // Manual Prev button returns to #1 Trending
    fireEvent.click(
      screen.getByRole('button', { name: 'Previous trending movie' }),
    );
    expect(screen.getByText('#1 Trending')).toBeInTheDocument();

    // Manual Next button advances to #2 Trending
    fireEvent.click(
      screen.getByRole('button', { name: 'Next trending movie' }),
    );
    expect(screen.getByText('#2 Trending')).toBeInTheDocument();

    // Only trending movies (3 in MOCK_MOVIES) appear in Trending tabs, not non-trending ones
    expect(screen.getAllByRole('tab')).toHaveLength(3);

    expect(
      screen.getByText(/Public Domain & Authorized Releases Only/i),
    ).toBeInTheDocument();

    vi.useRealTimers();
  });

  it('normalizes Google Drive image links while preserving ImgBB/Cloudinary URLs', () => {
    expect(
      normalizeImageUrl(
        'https://drive.google.com/file/d/IMG_FILE_123/view?usp=sharing',
      ),
    ).toBe('https://drive.google.com/thumbnail?id=IMG_FILE_123&sz=w1200');
    expect(normalizeImageUrl('https://i.ibb.co/abc/poster.jpg')).toBe(
      'https://i.ibb.co/abc/poster.jpg',
    );
  });

  it('shows 4-step stepper, File Verified summary card, and Online server badges', async () => {
    vi.spyOn(funnelService, 'fetchFunnelSettings').mockResolvedValue({
      step1Seconds: 0,
      step2Seconds: 0,
      step3Seconds: 0,
      step4Seconds: 0,
    });

    const token = makeDisplayToken({
      movieId: 'mov-1',
      movieTitle: 'Tears of Steel',
      quality: '1080p',
      size: '680 MB',
      format: 'MP4',
      step: 3,
      iat: 1000,
      exp: 9999999999999,
    });

    render(
      <MemoryRouter initialEntries={[`/dl/step-3/${token}`]}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByText('Checking')).toBeInTheDocument();
    expect(screen.getByText('Preparing')).toBeInTheDocument();
    expect(screen.getByText('Server')).toBeInTheDocument();
    expect(screen.getByText('Download')).toBeInTheDocument();

    expect(screen.getByText('Tears of Steel')).toBeInTheDocument();
    expect(screen.getByText('1080p • 680 MB • MP4')).toBeInTheDocument();
    expect(screen.getByText('File Verified')).toBeInTheDocument();
    expect(screen.getAllByText('Online')).toHaveLength(2);
  });
});
