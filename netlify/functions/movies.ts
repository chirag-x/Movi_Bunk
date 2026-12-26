import {
  getAllDownloadCounts,
  getCatalog,
  sanitizeMoviesForPublic,
  type BlobStoreAdapter,
} from './lib/blobs';

export async function handleGetMovies(
  req: Request,
  store?: BlobStoreAdapter,
): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const movies = await getCatalog(store);
    const counts = await getAllDownloadCounts(
      movies.map((m) => m.id),
      store,
    );
    const publicMovies = sanitizeMoviesForPublic(movies, counts);

    return new Response(JSON.stringify(publicMovies), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60, s-maxage=60',
      },
    });
  } catch (err) {
    console.error('GET /api/movies failed:', err);
    return Response.json(
      { error: 'Failed to load movie catalog' },
      { status: 500 },
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleGetMovies(req);
}
