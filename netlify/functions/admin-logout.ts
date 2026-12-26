import { buildClearCookie } from './lib/auth';

export async function handleAdminLogout(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  return new Response(JSON.stringify({ authenticated: false }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildClearCookie(req),
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminLogout(req);
}
