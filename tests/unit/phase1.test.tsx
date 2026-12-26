import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';

describe('Phase 1: Sticky Navbar, Live Search, Quick-Filter Pills & Routing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows debounced search auto-suggestions and navigates to /movie/:slug on click', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    const searchInput = screen.getByLabelText('Search movies');
    fireEvent.change(searchInput, { target: { value: 'Tears' } });

    // Before 250ms debounce, suggestions should not appear yet
    expect(
      screen.queryByRole('listbox', { name: 'Search suggestions' }),
    ).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(260);
    });

    const listbox = screen.getByRole('listbox', { name: 'Search suggestions' });
    expect(listbox).toBeInTheDocument();
    const suggestionItem = within(listbox).getByText('Tears of Steel');
    expect(suggestionItem).toBeInTheDocument();

    // Clicking the suggestion navigates to /movie/:slug
    fireEvent.click(suggestionItem);
    expect(screen.getByText('Technical Specs')).toBeInTheDocument();
  });

  it('closes search suggestions when Escape is pressed and clears on X click', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    const searchInput = screen.getByLabelText('Search movies');
    fireEvent.change(searchInput, { target: { value: 'Sintel' } });
    act(() => {
      vi.advanceTimersByTime(260);
    });

    expect(
      screen.getByRole('listbox', { name: 'Search suggestions' }),
    ).toBeInTheDocument();

    fireEvent.keyDown(searchInput, { key: 'Escape' });
    expect(
      screen.queryByRole('listbox', { name: 'Search suggestions' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Clear search'));
    expect(searchInput).toHaveValue('');
  });

  it('updates active quick-filter pill and toggles filter drawer', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    const trendingPill = screen.getByRole('button', { name: 'Trending' });
    expect(trendingPill).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(trendingPill);
    expect(trendingPill).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('3 titles')).toBeInTheDocument();

    const filtersBtn = screen.getByRole('button', { name: 'Toggle filters' });
    expect(filtersBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(filtersBtn);
    expect(filtersBtn).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('region', { name: 'Multi-filter drawer' }),
    ).toBeInTheDocument();
  });

  it('renders 404 NotFoundPage for unknown routes', () => {
    render(
      <MemoryRouter initialEntries={['/unknown-route']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Back to Catalog' }),
    ).toHaveAttribute('href', '/');
  });
});
