import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/app/App';
import { MOCK_MOVIES } from '../../src/data/mockMovies';

describe('Phase 0 Foundation & Mock Catalog', () => {
  it('renders the app shell cleanly', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getAllByText('MoviBunk').length).toBeGreaterThanOrEqual(2);
  });

  it('has valid public-domain mock movies with unique slugs and 4+ screenshots', () => {
    expect(MOCK_MOVIES.length).toBeGreaterThanOrEqual(6);

    const slugs = new Set<string>();
    for (const movie of MOCK_MOVIES) {
      expect(movie.id).toBeTruthy();
      expect(movie.slug).toBeTruthy();
      expect(slugs.has(movie.slug)).toBe(false);
      slugs.add(movie.slug);

      expect(movie.screenshots.length).toBeGreaterThanOrEqual(4);
      expect(movie.downloads.length).toBeGreaterThanOrEqual(1);
      for (const dl of movie.downloads) {
        expect(dl.mirrors).toBeUndefined();
      }
    }
  });
});
