import { addReport, type BlobStoreAdapter } from './lib/blobs';

export async function handleReportLink(
  req: Request,
  store?: BlobStoreAdapter,
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json()) as {
      movieId?: string;
      slug?: string;
      title?: string;
    };

    if (!body.movieId || !body.slug || !body.title) {
      return Response.json(
        { error: 'movieId, slug, and title are required' },
        { status: 400 },
      );
    }

    await addReport(
      body.movieId.slice(0, 64),
      body.slug.slice(0, 120),
      body.title.slice(0, 120),
      store,
    );

    return Response.json({ ok: true }, { status: 200 });
  } catch {
    return Response.json({ error: 'Failed to submit report' }, { status: 400 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleReportLink(req);
}
