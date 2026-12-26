import type { QualityOption } from '../../src/types/movie';
import { getCatalog, type BlobStoreAdapter } from './lib/blobs';
import { signFunnelToken, TokenError } from './lib/tokens';

export async function handleFunnelStart(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json()) as {
      movieId?: string;
      quality?: QualityOption;
    };

    if (!body.movieId || !body.quality) {
      return Response.json(
        { error: 'movieId and quality are required' },
        { status: 400 },
      );
    }

    const catalog = await getCatalog(options?.store);
    const movie = catalog.find((m) => m.id === body.movieId);
    if (!movie) {
      return Response.json({ error: 'Movie not found' }, { status: 404 });
    }

    const downloadEntry = movie.downloads.find(
      (d) => d.quality === body.quality,
    );
    if (!downloadEntry) {
      return Response.json(
        { error: 'Requested quality not available' },
        { status: 400 },
      );
    }

    const token = signFunnelToken(
      {
        movieId: movie.id,
        movieTitle: movie.title,
        quality: body.quality,
        size: downloadEntry.size,
        format: downloadEntry.format,
        step: 1,
      },
      options?.secret,
      options?.nowMs,
    );

    return Response.json({ token }, { status: 200 });
  } catch (err) {
    if (err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      { error: 'Invalid request payload' },
      { status: 400 },
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleFunnelStart(req);
}
