import { addMovieRequest, type BlobStoreAdapter } from './lib/blobs';

export async function handleRequestMovie(
  req: Request,
  store?: BlobStoreAdapter,
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json()) as {
      title?: string;
      year?: string;
      language?: string;
      notes?: string;
    };

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) {
      return Response.json(
        { error: 'Movie title is required' },
        { status: 400 },
      );
    }

    await addMovieRequest(
      {
        title: title.slice(0, 120),
        year:
          typeof body.year === 'string'
            ? body.year.trim().slice(0, 10)
            : undefined,
        language:
          typeof body.language === 'string'
            ? body.language.trim().slice(0, 40)
            : undefined,
        notes:
          typeof body.notes === 'string'
            ? body.notes.trim().slice(0, 300)
            : undefined,
      },
      store,
    );

    return Response.json({ ok: true }, { status: 200 });
  } catch {
    return Response.json(
      { error: 'Failed to submit movie request' },
      { status: 400 },
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleRequestMovie(req);
}
