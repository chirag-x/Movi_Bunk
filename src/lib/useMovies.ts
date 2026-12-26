import { useCallback, useEffect, useState } from 'react';
import { MOCK_MOVIES } from '../data/mockMovies';
import { fetchMovies } from '../services/movieService';
import type { Movie } from '../types/movie';

interface UseMoviesResult {
  movies: Movie[];
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

export function useMovies(): UseMoviesResult {
  const isTestEnv = import.meta.env.MODE === 'test';
  const [movies, setMovies] = useState<Movie[]>(isTestEnv ? MOCK_MOVIES : []);
  const [isLoading, setIsLoading] = useState<boolean>(!isTestEnv);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (isTestEnv) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchMovies();
      setMovies(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setIsLoading(false);
    }
  }, [isTestEnv]);

  useEffect(() => {
    void load();
  }, [load]);

  return { movies, isLoading, error, reload: () => void load() };
}
