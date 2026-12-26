import { AuthError, requireAdmin } from './lib/auth';
import {
  clearReport,
  getReports,
  type BlobStoreAdapter,
} from './lib/blobs';
import { TokenError } from './lib/tokens';

export async function handleAdminReports(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  try {
    requireAdmin(req, options?.secret, options?.nowMs);

    if (req.method === 'GET') {
      const reports = await getReports(options?.store);
      return Response.json(reports, { status: 200 });
    }

    if (req.method === 'DELETE') {
      const movieId = new URL(req.url).searchParams.get('movieId');
      if (!movieId) {
        return Response.json(
          { error: 'movieId query param is required' },
          { status: 400 },
        );
      }
      const next = await clearReport(movieId, options?.store);
      return Response.json(next, { status: 200 });
    }

    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  } catch (err) {
    if (err instanceof AuthError || err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Report operation failed' }, { status: 500 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminReports(req);
}
