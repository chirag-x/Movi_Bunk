export async function handleRobots(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const origin = new URL(req.url).origin;
  const body = [
    'User-agent: *',
    'Allow: /',
    'Allow: /movie/',
    'Disallow: /dl/',
    'Disallow: /api/',
    'Disallow: /mb-portal-9x7k',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  return handleRobots(req);
}
