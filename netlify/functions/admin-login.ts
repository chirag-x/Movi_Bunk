import {
  buildSessionCookie,
  signAdminSession,
  verifyAdminPassword,
} from './lib/auth';
import { TokenError } from './lib/tokens';

export async function handleAdminLogin(
  req: Request,
  options?: { expectedPassword?: string; secret?: string; nowMs?: number; skipDelay?: boolean },
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json()) as { password?: string };
    const password = body.password ?? '';

    if (!verifyAdminPassword(password, options?.expectedPassword)) {
      if (!options?.skipDelay) {
        await new Promise((r) => setTimeout(r, 500));
      }
      return Response.json({ error: 'Invalid admin password' }, { status: 401 });
    }

    const sessionToken = signAdminSession(options?.secret, options?.nowMs);
    return new Response(JSON.stringify({ authenticated: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': buildSessionCookie(sessionToken, req),
      },
    });
  } catch (err) {
    if (err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Invalid login payload' }, { status: 400 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminLogin(req);
}
