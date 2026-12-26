import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import * as funnelService from '../../src/services/funnelService';

describe('Phase 3: Movie Details Page & Screenshot Lightbox', () => {
  it('renders hero, specs box, 16:9 screenshots, download buttons, and related movies', () => {
    render(
      <MemoryRouter initialEntries={['/movie/tears-of-steel-2012']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: 'Tears of Steel' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Technical Specs')).toBeInTheDocument();
    expect(screen.getByText('Ian Hubert • Derek de Lint • Sergio Hasselbaink • Vanja Rukavina')).toBeInTheDocument();
    expect(screen.getByText('Download 1080p')).toBeInTheDocument();
    expect(screen.getByText('Related Titles')).toBeInTheDocument();
    expect(screen.getAllByLabelText('Sponsored advertisement')).toHaveLength(2);
  });

  it('opens screenshot lightbox, navigates with keyboard, and closes on Escape', () => {
    render(
      <MemoryRouter initialEntries={['/movie/tears-of-steel-2012']}>
        <App />
      </MemoryRouter>,
    );

    const firstThumb = screen.getByAltText('Tears of Steel screenshot 1');
    expect(firstThumb).toHaveAttribute('loading', 'lazy');
    fireEvent.click(firstThumb);

    expect(
      screen.getByRole('dialog', { name: 'Tears of Steel screenshot preview' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Screenshot 1 / 4')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('Screenshot 2 / 4')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText('Screenshot 1 / 4')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Tears of Steel screenshot preview' }),
    ).not.toBeInTheDocument();
  });

  it('navigates to Step 2 funnel when clicking a quality download button', async () => {
    vi.spyOn(funnelService, 'startFunnel').mockResolvedValueOnce({
      token: 'mock-step1-token',
    });

    render(
      <MemoryRouter initialEntries={['/movie/tears-of-steel-2012']}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Download 1080p/i }));
    await waitFor(() => {
      expect(screen.getByText('Step 1 of 4')).toBeInTheDocument();
    });
  });

  it('renders 404 Movie Not Found for unknown slugs', () => {
    render(
      <MemoryRouter initialEntries={['/movie/non-existent-slug']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByText('Movie Not Found')).toBeInTheDocument();
  });
});
