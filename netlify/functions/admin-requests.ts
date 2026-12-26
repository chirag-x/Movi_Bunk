import { AuthError, requireAdmin } from './lib/auth';
import {
  deleteMovieRequest,
  getMovieRequests,
  type BlobStoreAdapter,
} from './lib/blobs';
import { TokenError } from './lib/tokens';

export async function handleAdminRequests(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  try {
    requireAdmin(req, options?.secret, options?.nowMs);

    if (req.method === 'GET') {
      const requests = await getMovieRequests(options?.store);
      return Response.json(requests, { status: 200 });
    }

    if (req.method === 'DELETE') {
      const id = new URL(req.url).searchParams.get('id');
      if (!id) {
        return Response.json(
          { error: 'id query param is required' },
          { status: 400 },
        );
      }
      const next = await deleteMovieRequest(id, options?.store);
      return Response.json(next, { status: 200 });
    }

    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  } catch (err) {
    if (err instanceof AuthError || err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      { error: 'Request operation failed' },
      { status: 500 },
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminRequests(req);
}
