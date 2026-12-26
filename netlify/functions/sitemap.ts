import { getCatalog, type BlobStoreAdapter } from './lib/blobs';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function handleSitemap(
  req: Request,
  store?: BlobStoreAdapter,
): Promise<Response> {
  if (req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const origin = new URL(req.url).origin;
  const movies = await getCatalog(store);

  const urls = [
    `  <url>\n    <loc>${escapeXml(origin)}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...movies.map((m) => {
      const lastmod = m.createdAt ? m.createdAt.slice(0, 10) : '';
      const imageBlock = m.posterUrl
        ? `\n    <image:image>\n      <image:loc>${escapeXml(m.posterUrl)}</image:loc>\n      <image:title>${escapeXml(`${m.title} (${m.releaseYear}) Poster`)}</image:title>\n    </image:image>`
        : '';
      return `  <url>\n    <loc>${escapeXml(`${origin}/movie/${m.slug}`)}</loc>${
        lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ''
      }\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>${imageBlock}\n  </url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  return handleSitemap(req);
}
