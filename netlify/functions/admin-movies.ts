import type { Movie } from '../../src/types/movie';
import { AuthError, requireAdmin } from './lib/auth';
import {
  getAllDownloadCounts,
  getCatalog,
  saveCatalog,
  type BlobStoreAdapter,
} from './lib/blobs';
import {
  validateAndNormalizeMovie,
  ValidationError,
} from './lib/driveUrl';
import { TokenError } from './lib/tokens';

export async function handleAdminMovies(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  try {
    requireAdmin(req, options?.secret, options?.nowMs);
    const url = new URL(req.url);
    const store = options?.store;

    if (req.method === 'GET') {
      const movies = await getCatalog(store);
      const counts = await getAllDownloadCounts(
        movies.map((m) => m.id),
        store,
      );
      const merged = movies.map((m) => ({
        ...m,
        downloadCount: counts[m.id] ?? m.downloadCount ?? 0,
      }));
      return Response.json(merged, { status: 200 });
    }

    if (req.method === 'POST') {
      const action = url.searchParams.get('action');
      const movies = await getCatalog(store);

      if (action === 'import') {
        const importedRaw = (await req.json()) as unknown;
        if (!Array.isArray(importedRaw)) {
          return Response.json(
            { error: 'Import payload must be a JSON array of movies' },
            { status: 400 },
          );
        }
        const validated: Movie[] = [];
        for (const item of importedRaw) {
          validated.push(
            validateAndNormalizeMovie(item as Partial<Movie>, validated),
          );
        }
        await saveCatalog(validated, store);
        return Response.json({ count: validated.length }, { status: 200 });
      }

      const body = (await req.json()) as Partial<Movie>;
      const newMovie = validateAndNormalizeMovie(body, movies);
      const nextCatalog = [newMovie, ...movies];
      await saveCatalog(nextCatalog, store);
      return Response.json(newMovie, { status: 201 });
    }

    if (req.method === 'PUT') {
      const body = (await req.json()) as Partial<Movie>;
      if (!body.id) {
        return Response.json(
          { error: 'Movie id is required for update' },
          { status: 400 },
        );
      }
      const movies = await getCatalog(store);
      const idx = movies.findIndex((m) => m.id === body.id);
      if (idx === -1) {
        return Response.json({ error: 'Movie not found' }, { status: 404 });
      }
      const updated = validateAndNormalizeMovie(body, movies, body.id);
      const nextCatalog = [...movies];
      nextCatalog[idx] = updated;
      await saveCatalog(nextCatalog, store);
      return Response.json(updated, { status: 200 });
    }

    if (req.method === 'DELETE') {
      const id = url.searchParams.get('id');
      if (!id) {
        return Response.json(
          { error: 'Query param ?id= is required' },
          { status: 400 },
        );
      }
      const movies = await getCatalog(store);
      const filtered = movies.filter((m) => m.id !== id);
      if (filtered.length === movies.length) {
        return Response.json({ error: 'Movie not found' }, { status: 404 });
      }
      await saveCatalog(filtered, store);
      return Response.json({ deleted: id }, { status: 200 });
    }

    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  } catch (err) {
    if (err instanceof AuthError || err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof ValidationError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Admin operation failed' }, { status: 500 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminMovies(req);
}
