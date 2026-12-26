import type { AdConfig, FunnelSettings, MovieRequest } from '../types/funnel';
import type { Movie } from '../types/movie';

async function parseApiResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Admin API unavailable. Make sure you are running `npm run dev:netlify`.',
    );
  }
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

export async function checkAdminSession(): Promise<boolean> {
  try {
    const res = await fetch('/api/admin-me', { credentials: 'include' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function loginAdmin(password: string): Promise<void> {
  const res = await fetch('/api/admin-login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  await parseApiResponse<{ authenticated: boolean }>(res);
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/admin-logout', {
    method: 'POST',
    credentials: 'include',
  });
}

export async function fetchAdminMovies(): Promise<Movie[]> {
  const res = await fetch('/api/admin-movies', { credentials: 'include' });
  return parseApiResponse<Movie[]>(res);
}

export async function createAdminMovie(movie: Partial<Movie>): Promise<Movie> {
  const res = await fetch('/api/admin-movies', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(movie),
  });
  return parseApiResponse<Movie>(res);
}

export async function updateAdminMovie(movie: Partial<Movie>): Promise<Movie> {
  const res = await fetch('/api/admin-movies', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(movie),
  });
  return parseApiResponse<Movie>(res);
}

export async function deleteAdminMovie(id: string): Promise<void> {
  const res = await fetch(
    `/api/admin-movies?id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      credentials: 'include',
    },
  );
  await parseApiResponse<{ deleted: string }>(res);
}

export async function importAdminCatalog(
  movies: Partial<Movie>[],
): Promise<{ count: number }> {
  const res = await fetch('/api/admin-movies?action=import', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(movies),
  });
  return parseApiResponse<{ count: number }>(res);
}

export async function fetchAdminSettings(): Promise<FunnelSettings> {
  const res = await fetch('/api/admin-settings', { credentials: 'include' });
  return parseApiResponse<FunnelSettings>(res);
}

export async function updateAdminSettings(
  settings: FunnelSettings,
): Promise<FunnelSettings> {
  const res = await fetch('/api/admin-settings', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  return parseApiResponse<FunnelSettings>(res);
}

export interface BrokenLinkReport {
  movieId: string;
  slug: string;
  title: string;
  count: number;
  lastReportedAt: string;
}

export async function fetchAdminReports(): Promise<BrokenLinkReport[]> {
  const res = await fetch('/api/admin-reports', { credentials: 'include' });
  return parseApiResponse<BrokenLinkReport[]>(res);
}

export async function resolveAdminReport(
  movieId: string,
): Promise<BrokenLinkReport[]> {
  const res = await fetch(
    `/api/admin-reports?movieId=${encodeURIComponent(movieId)}`,
    {
      method: 'DELETE',
      credentials: 'include',
    },
  );
  return parseApiResponse<BrokenLinkReport[]>(res);
}

export interface TmdbAutofillData {
  title: string;
  releaseYear: number;
  rating: number;
  runtimeMinutes: number;
  synopsis: string;
  director: string;
  cast: string[];
  posterUrl: string;
  backdropUrl: string;
  trailerUrl?: string;
  screenshots?: string[];
  categories: string[];
  languages: string[];
  notice?: string;
}

export async function fetchTmdbMovie(
  tmdbId: string,
): Promise<TmdbAutofillData> {
  const res = await fetch(
    `/api/admin-tmdb?id=${encodeURIComponent(tmdbId.trim())}`,
    { credentials: 'include' },
  );
  return parseApiResponse<TmdbAutofillData>(res);
}

export async function fetchAdminAds(): Promise<AdConfig> {
  const res = await fetch('/api/admin-ads', { credentials: 'include' });
  return parseApiResponse<AdConfig>(res);
}

export async function updateAdminAds(config: AdConfig): Promise<AdConfig> {
  const res = await fetch('/api/admin-ads', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  return parseApiResponse<AdConfig>(res);
}

export async function fetchAdminRequests(): Promise<MovieRequest[]> {
  const res = await fetch('/api/admin-requests', { credentials: 'include' });
  return parseApiResponse<MovieRequest[]>(res);
}

export async function deleteAdminRequest(
  id: string,
): Promise<MovieRequest[]> {
  const res = await fetch(
    `/api/admin-requests?id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      credentials: 'include',
    },
  );
  return parseApiResponse<MovieRequest[]>(res);
}
