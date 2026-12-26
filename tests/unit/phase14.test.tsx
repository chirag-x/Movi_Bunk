import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { MOCK_MOVIES } from '../../src/data/mockMovies';
import { triggerPopunderOnce } from '../../src/lib/adManager';
import { ADMIN_ROUTE_PATH } from '../../src/lib/adminRoute';
import * as adminService from '../../src/services/adminService';

describe('Phase 14: Popunder Cooldown, AdSlots & Admin Analytics', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('enforces popunder frequency cap (1 per cooldown window in seconds)', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const t0 = 1_700_000_000_000;

    // First click triggers popunder
    expect(triggerPopunderOnce('https://ads.example.com/pop', 30, t0)).toBe(
      true,
    );
    expect(openSpy).toHaveBeenCalledTimes(1);

    // Click 10 seconds later is blocked by 30-sec cooldown
    expect(
      triggerPopunderOnce('https://ads.example.com/pop', 30, t0 + 10_000),
    ).toBe(false);
    expect(openSpy).toHaveBeenCalledTimes(1);

    // Click 31 seconds later triggers again
    expect(
      triggerPopunderOnce('https://ads.example.com/pop', 30, t0 + 31_000),
    ).toBe(true);
    expect(openSpy).toHaveBeenCalledTimes(2);
  });

  it('renders Analytics Summary Card and Ad Monetization Settings in Admin', async () => {
    vi.spyOn(adminService, 'checkAdminSession').mockResolvedValueOnce(true);
    vi.spyOn(adminService, 'fetchAdminMovies').mockResolvedValueOnce(
      MOCK_MOVIES,
    );
    vi.spyOn(adminService, 'fetchAdminReports').mockResolvedValueOnce([]);
    vi.spyOn(adminService, 'fetchAdminAds').mockResolvedValueOnce({
      popunderUrl: 'https://ads.example.com/pop',
      directLinkUrl: 'https://ads.example.com/direct',
      socialBarScriptUrl: '',
      popunderCooldownSeconds: 45,
    });

    render(
      <MemoryRouter initialEntries={[ADMIN_ROUTE_PATH]}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('region', { name: 'Analytics Summary' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Total Catalog Movies')).toBeInTheDocument();
    expect(screen.getByText('Total Downloads')).toBeInTheDocument();
    expect(screen.getByText('Top 3 Most Downloaded')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ads' }));

    await waitFor(() => {
      expect(
        screen.getByLabelText('Popunder / OnClick URL (Adsterra / Monetag)'),
      ).toHaveValue('https://ads.example.com/pop');
    });
    expect(
      screen.getByText(/Download Step Timer Settings \(Seconds\)/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Ads Manager \(Zero-Redeploy\)/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Home Page')).toBeInTheDocument();
    expect(screen.getByText('Movie Detail Page')).toBeInTheDocument();
    expect(screen.getByText('Download Step 1 (Checking)')).toBeInTheDocument();
    expect(screen.getByText('Download Step 4 (Final Download)')).toBeInTheDocument();
  });
});
