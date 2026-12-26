import { MOCK_MOVIES } from '../data/mockMovies';
import type { Movie } from '../types/movie';

export async function fetchMovies(): Promise<Movie[]> {
  try {
    const response = await fetch('/api/movies', {
      headers: { Accept: 'application/json' },
    });

    const contentType = response.headers.get('content-type') ?? '';
    if (!response.ok) {
      throw new Error(`Catalog API returned ${response.status}`);
    }

    if (!contentType.includes('application/json')) {
      if (import.meta.env.DEV) {
        return MOCK_MOVIES;
      }
      throw new Error('Unexpected response format from catalog API');
    }

    const data = (await response.json()) as unknown;
    if (!Array.isArray(data)) {
      throw new Error('Invalid catalog payload');
    }
    return data as Movie[];
  } catch (err) {
    if (import.meta.env.DEV) {
      return MOCK_MOVIES;
    }
    throw err instanceof Error ? err : new Error('Failed to load catalog');
  }
}
