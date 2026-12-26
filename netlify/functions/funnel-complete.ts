import {
  getCatalog,
  getFunnelSettings,
  incrementDownloadCount,
  type BlobStoreAdapter,
} from './lib/blobs';
import { TokenError, verifyFunnelToken } from './lib/tokens';

export async function handleFunnelComplete(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json()) as { token?: string };
    const nowMs = options?.nowMs ?? Date.now();
    const payload = verifyFunnelToken(body.token ?? '', options?.secret, nowMs);

    if (payload.step !== 4) {
      return Response.json(
        { error: 'Invalid download step order' },
        { status: 403 },
      );
    }

    const settings = await getFunnelSettings(options?.store);
    const minWaitMs = settings.step4Seconds * 1000;
    const elapsed = nowMs - payload.iat;
    if (elapsed < minWaitMs) {
      const remainingSec = Math.ceil((minWaitMs - elapsed) / 1000);
      return Response.json(
        { error: `Please wait ${remainingSec}s before starting download.` },
        { status: 400 },
      );
    }

    const catalog = await getCatalog(options?.store);
    const movie = catalog.find((m) => m.id === payload.movieId);
    const dl = movie?.downloads.find((d) => d.quality === payload.quality);

    if (!movie || !dl || !dl.mirrors || !dl.mirrors[0]) {
      return Response.json(
        { error: 'Download link not available' },
        { status: 404 },
      );
    }

    const mirrorIdx: 0 | 1 = payload.mirrorIndex === 1 && dl.mirrors[1] ? 1 : 0;
    const downloadUrl = dl.mirrors[mirrorIdx] || dl.mirrors[0];

    await incrementDownloadCount(movie.id, options?.store);

    return Response.json(
      {
        downloadUrl,
        movieTitle: movie.title,
        quality: payload.quality,
        mirrorLabel:
          mirrorIdx === 0 ? 'Server 1 (Primary)' : 'Server 2 (Backup)',
        hasBackupMirror: Boolean(dl.mirrors[1]),
      },
      { status: 200 },
    );
  } catch (err) {
    if (err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleFunnelComplete(req);
}
