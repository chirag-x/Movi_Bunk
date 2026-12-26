import {
  getCatalog,
  getFunnelSettings,
  type BlobStoreAdapter,
} from './lib/blobs';
import {
  signFunnelToken,
  TokenError,
  verifyFunnelToken,
} from './lib/tokens';

export async function handleFunnelMirror(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json()) as {
      token?: string;
      mirrorIndex?: number;
    };

    const nowMs = options?.nowMs ?? Date.now();
    const payload = verifyFunnelToken(body.token ?? '', options?.secret, nowMs);

    if (payload.step !== 3) {
      return Response.json(
        { error: 'Invalid download step order' },
        { status: 403 },
      );
    }

    const settings = await getFunnelSettings(options?.store);
    const minWaitMs = settings.step3Seconds * 1000;
    const elapsed = nowMs - payload.iat;
    if (elapsed < minWaitMs) {
      const remainingSec = Math.ceil((minWaitMs - elapsed) / 1000);
      return Response.json(
        { error: `Please wait ${remainingSec}s before selecting a server.` },
        { status: 400 },
      );
    }

    if (body.mirrorIndex !== 0 && body.mirrorIndex !== 1) {
      return Response.json(
        { error: 'Invalid server selection' },
        { status: 400 },
      );
    }

    const catalog = await getCatalog(options?.store);
    const movie = catalog.find((m) => m.id === payload.movieId);
    const dl = movie?.downloads.find((d) => d.quality === payload.quality);

    if (!movie || !dl) {
      return Response.json(
        { error: 'Movie or quality no longer available' },
        { status: 404 },
      );
    }

    const mirrors = dl.mirrors ?? [];
    if (mirrors.length === 0 || !mirrors[0]) {
      return Response.json(
        { error: 'No download servers available for this quality' },
        { status: 404 },
      );
    }

    const resolvedMirror: 0 | 1 =
      body.mirrorIndex === 1 && mirrors[1] ? 1 : 0;

    const nextToken = signFunnelToken(
      {
        movieId: payload.movieId,
        movieTitle: payload.movieTitle ?? movie.title,
        quality: payload.quality,
        size: payload.size ?? dl.size,
        format: payload.format ?? dl.format,
        mirrorIndex: resolvedMirror,
        step: 4,
      },
      options?.secret,
      nowMs,
    );

    return Response.json({ token: nextToken }, { status: 200 });
  } catch (err) {
    if (err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleFunnelMirror(req);
}
