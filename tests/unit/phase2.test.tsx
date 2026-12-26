import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/app/App';
import { MOCK_MOVIES } from '../../src/data/mockMovies';
import { filterAndSortMovies } from '../../src/lib/catalogFilter';
import { DEFAULT_FILTER_STATE } from '../../src/lib/filterConstants';

describe('Phase 2: Catalog Filter Engine', () => {
  it('filters by quick pill, stacked multi-filters, and sorts accurately', () => {
    const trendingOnly = filterAndSortMovies(MOCK_MOVIES, {
      ...DEFAULT_FILTER_STATE,
      quickPill: 'trending',
    });
    expect(trendingOnly.every((m) => m.isTrending)).toBe(true);

    const sciFi4k = filterAndSortMovies(MOCK_MOVIES, {
      ...DEFAULT_FILTER_STATE,
      genres: ['sci-fi'],
      qualities: ['4K'],
    });
    expect(sciFi4k.map((m) => m.title)).toEqual(['Tears of Steel']);

    const classicMovies = filterAndSortMovies(MOCK_MOVIES, {
      ...DEFAULT_FILTER_STATE,
      year: 'classic',
      sortBy: 'rating',
    });
    expect(classicMovies.map((m) => m.title)).toEqual([
      'Charade',
      'Night of the Living Dead',
    ]);
  });

  it('sorts by latest-added and release-date', () => {
    const byLatest = filterAndSortMovies(MOCK_MOVIES, {
      ...DEFAULT_FILTER_STATE,
      sortBy: 'latest-added',
    });
    expect(byLatest[0].title).toBe('Cosmos Laundromat');

    const byRelease = filterAndSortMovies(MOCK_MOVIES, {
      ...DEFAULT_FILTER_STATE,
      sortBy: 'release-date',
    });
    expect(byRelease[0].releaseYear).toBe(2015);
  });
});

describe('Phase 2: FilterDrawer & Responsive PosterGrid UI', () => {
  afterEach(() => {
    window.localStorage.clear();
  });
  it('renders poster cards with lazy loading and navigates on card click', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    const posterImg = screen.getByAltText('Tears of Steel (2012) poster');
    expect(posterImg).toHaveAttribute('loading', 'lazy');

    fireEvent.click(posterImg);
    expect(screen.getByText('Technical Specs')).toBeInTheDocument();
  });

  it('stacks multi-filters, shows empty state when no match, and resets filters', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Toggle filters' }));

    // Stack Horror + 4K (no mock movie has both)
    fireEvent.click(screen.getByRole('button', { name: 'Horror' }));
    fireEvent.click(screen.getByRole('button', { name: '4K' }));

    expect(screen.getByText('No movies match your filters')).toBeInTheDocument();
    expect(screen.getByText('0 titles')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(screen.getByText(`${MOCK_MOVIES.length} titles`)).toBeInTheDocument();
    expect(
      screen.getByAltText('Tears of Steel (2012) poster'),
    ).toBeInTheDocument();
  });
});
