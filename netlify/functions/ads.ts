import { getAdConfig, type BlobStoreAdapter } from './lib/blobs';

export async function handleGetAds(
  req: Request,
  store?: BlobStoreAdapter,
): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const config = await getAdConfig(store);
    return new Response(JSON.stringify(config), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60, s-maxage=60',
      },
    });
  } catch {
    return Response.json(
      { error: 'Failed to load ad config' },
      { status: 500 },
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleGetAds(req);
}
