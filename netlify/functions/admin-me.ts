import { AuthError, requireAdmin } from './lib/auth';

export async function handleAdminMe(
  req: Request,
  options?: { secret?: string; nowMs?: number },
): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    requireAdmin(req, options?.secret, options?.nowMs);
    return Response.json({ authenticated: true }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return Response.json({ authenticated: false }, { status: 401 });
    }
    return Response.json({ authenticated: false }, { status: 500 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminMe(req);
}
