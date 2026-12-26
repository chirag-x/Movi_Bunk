import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import * as funnelService from '../../src/services/funnelService';

describe('Phase 6 & 11: 4-Step Configurable Funnel UI (No Technical Jargon)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(funnelService, 'fetchFunnelSettings').mockResolvedValue({
      step1Seconds: 3,
      step2Seconds: 4,
      step3Seconds: 2,
      step4Seconds: 2,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('enforces configurable countdowns across Step 1 -> Step 2 -> Step 3 -> Step 4', async () => {
    vi.spyOn(funnelService, 'advanceFunnelStep')
      .mockResolvedValueOnce({ token: 'step2-token' })
      .mockResolvedValueOnce({ token: 'step3-token' });
    vi.spyOn(funnelService, 'selectFunnelMirror').mockResolvedValueOnce({
      token: 'step4-token',
    });
    vi.spyOn(funnelService, 'completeFunnel').mockResolvedValueOnce({
      downloadUrl: 'https://drive.google.com/uc?export=download&id=DRIVE_B_ID',
      movieTitle: 'Tears of Steel',
      quality: '1080p',
      mirrorLabel: 'Server 2 (Backup)',
      hasBackupMirror: true,
    });

    render(
      <MemoryRouter initialEntries={['/dl/step-1/step1-token']}>
        <App />
      </MemoryRouter>,
    );

    // Let fetchFunnelSettings resolve
    await act(async () => {
      await Promise.resolve();
    });

    // Step 1 (3s)
    const btn1 = screen.getByRole('button', { name: /Continue \(1 of 4\)/i });
    expect(btn1).toBeDisabled();
    for (let i = 0; i < 3; i++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(btn1).toBeEnabled();
    await act(async () => {
      fireEvent.click(btn1);
    });

    // Step 2 (4s)
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
    await act(async () => {
      await Promise.resolve();
    });
    const btn2 = screen.getByRole('button', { name: /Continue \(2 of 4\)/i });
    for (let i = 0; i < 4; i++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(btn2).toBeEnabled();
    await act(async () => {
      fireEvent.click(btn2);
    });

    // Step 3 (2s) — Verify no "Google Drive" / "Drive A" / "Drive B" wording
    expect(screen.getByText('Step 3 of 4')).toBeInTheDocument();
    expect(screen.queryByText(/Google Drive/i)).not.toBeInTheDocument();
    expect(screen.getByText('Server 1 (Primary)')).toBeInTheDocument();
    expect(screen.getByText('Server 2 (Backup)')).toBeInTheDocument();

    await act(async () => {
      await Promise.resolve();
    });
    for (let i = 0; i < 2; i++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    await act(async () => {
      fireEvent.click(screen.getByText('Server 2 (Backup)'));
    });

    // Step 4 (2s)
    expect(screen.getByText('Step 4 of 4')).toBeInTheDocument();
    expect(screen.getByText(/Download limit reached\?/i)).toBeInTheDocument();
    expect(screen.queryByText(/Google/i)).not.toBeInTheDocument();

    await act(async () => {
      await Promise.resolve();
    });
    for (let i = 0; i < 2; i++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download Now/i }));
    });

    const link = screen.getByRole('link', { name: /Start File Download/i });
    expect(link).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=DRIVE_B_ID',
    );
  });

  it('shows clean error UI when Step 4 token is rejected', async () => {
    vi.spyOn(funnelService, 'completeFunnel').mockRejectedValueOnce(
      new Error('Funnel token has expired. Please start again.'),
    );

    render(
      <MemoryRouter initialEntries={['/dl/step-4/expired-token']}>
        <App />
      </MemoryRouter>,
    );

    await act(async () => {
      await Promise.resolve();
    });
    for (let i = 0; i < 2; i++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download Now/i }));
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Funnel token has expired. Please start again.',
    );
  });
});
