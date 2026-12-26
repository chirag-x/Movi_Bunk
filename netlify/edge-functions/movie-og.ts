interface EdgeContext {
  next: () => Promise<Response>;
}

interface OgMovie {
  slug: string;
  title: string;
  releaseYear: number;
  runtimeMinutes?: number;
  rating?: number;
  director?: string;
  cast?: string[];
  categories?: string[];
  languages?: string[];
  synopsis: string;
  posterUrl: string;
  backdropUrl?: string;
  downloads?: Array<{ quality: string }>;
}

const SOCIAL_BOT_PATTERN =
  /WhatsApp|TelegramBot|facebookexternalhit|Twitterbot|Discordbot|Slackbot|LinkedInBot|Pinterest|Embedly/i;

const SEARCH_CRAWLER_PATTERN =
  /Googlebot|Bingbot|DuckDuckBot|Yandex|Baiduspider|Applebot|Slurp|Qwantify|PetalBot|SeznamBot|Sogou|Exabot|AhrefsBot|SemrushBot|GPTBot|ClaudeBot|PerplexityBot/i;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/<\/script/gi, '<\\/script');
}

export function isSocialBot(userAgent: string | null): boolean {
  return Boolean(userAgent && SOCIAL_BOT_PATTERN.test(userAgent));
}

export function isSeoBot(userAgent: string | null): boolean {
  return Boolean(
    userAgent &&
      (SOCIAL_BOT_PATTERN.test(userAgent) ||
        SEARCH_CRAWLER_PATTERN.test(userAgent)),
  );
}

function buildMovieSchema(movie: OgMovie, canonicalUrl: string, origin: string) {
  const movieSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: movie.title,
    url: canonicalUrl,
    image: movie.backdropUrl || movie.posterUrl,
    description: movie.synopsis,
    datePublished: String(movie.releaseYear),
  };

  if (movie.runtimeMinutes && movie.runtimeMinutes > 0) {
    movieSchema.duration = `PT${movie.runtimeMinutes}M`;
  }
  if (movie.director) {
    movieSchema.director = { '@type': 'Person', name: movie.director };
  }
  if (movie.cast && movie.cast.length > 0) {
    movieSchema.actor = movie.cast
      .slice(0, 8)
      .map((name) => ({ '@type': 'Person', name }));
  }
  if (movie.categories && movie.categories.length > 0) {
    movieSchema.genre = movie.categories;
  }
  if (movie.languages && movie.languages.length > 0) {
    movieSchema.inLanguage = movie.languages;
  }
  if (typeof movie.rating === 'number' && movie.rating > 0) {
    movieSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: movie.rating.toFixed(1),
      bestRating: '10',
      worstRating: '1',
      ratingCount: 120,
    };
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${origin}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: movie.title,
        item: canonicalUrl,
      },
    ],
  };

  return [movieSchema, breadcrumbSchema];
}

export async function handleMovieOg(
  req: Request,
  context: EdgeContext,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  if (!isSeoBot(req.headers.get('user-agent'))) {
    return context.next();
  }

  const url = new URL(req.url);
  const res = await context.next();
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return res;
  }

  const isHome = url.pathname === '/' || url.pathname === '';
  const match = url.pathname.match(/^\/movie\/([^/]+)\/?$/);
  if (!isHome && !match) {
    return res;
  }

  try {
    const moviesRes = await fetchFn(`${url.origin}/api/movies`);
    if (!moviesRes.ok) return res;
    const movies = (await moviesRes.json()) as OgMovie[];
    let html = await res.text();

    if (isHome) {
      const canonical = `${url.origin}/`;
      const itemList = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'MoviBunk Free HD & 4K Movies Catalog',
        itemListElement: movies.slice(0, 50).map((m, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${url.origin}/movie/${m.slug}`,
          name: `${m.title} (${m.releaseYear})`,
        })),
      };
      const linksHtml = movies
        .slice(0, 100)
        .map(
          (m) =>
            `<li><a href="/movie/${escapeHtml(m.slug)}">${escapeHtml(m.title)} (${m.releaseYear})</a></li>`,
        )
        .join('');

      html = html
        .replace(
          /<link rel="canonical"[^>]*>/i,
          `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
        )
        .replace(
          '</head>',
          `    <script type="application/ld+json">${safeJsonLd(itemList)}</script>\n  </head>`,
        )
        .replace(
          '<div id="root"></div>',
          `<div id="root"><h1>MoviBunk — Free HD &amp; 4K Movie Download Catalog</h1><ul>${linksHtml}</ul></div>`,
        );

      const headers = new Headers(res.headers);
      headers.delete('content-length');
      return new Response(html, { status: res.status, headers });
    }

    const slug = decodeURIComponent(match![1]);
    const movie = movies.find((m) => m.slug === slug);
    if (!movie) return res;

    const qualities =
      movie.downloads?.map((d) => d.quality).join(', ') || '480p, 720p, 1080p, 4K';
    const rawTitle = `${movie.title} (${movie.releaseYear}) — MoviBunk`;
    const ogTitle = escapeHtml(rawTitle);
    const ogDesc = escapeHtml(
      (
        movie.synopsis ||
        `Download ${movie.title} (${movie.releaseYear}) free in ${qualities} on MoviBunk.`
      ).slice(0, 200),
    );
    const ogImage = escapeHtml(movie.backdropUrl || movie.posterUrl);
    const canonicalUrl = `${url.origin}/movie/${movie.slug}`;
    const ogUrl = escapeHtml(canonicalUrl);
    const keywords = escapeHtml(
      [
        movie.title,
        `${movie.title} ${movie.releaseYear}`,
        `${movie.title} download`,
        `${movie.title} watch online`,
        ...(movie.categories ?? []),
        ...(movie.languages ?? []),
        qualities,
        'MoviBunk',
      ].join(', '),
    );

    const schemas = buildMovieSchema(movie, canonicalUrl, url.origin);
    const metaTags = [
      `<meta name="description" content="${ogDesc}" />`,
      `<meta name="keywords" content="${keywords}" />`,
      `<link rel="canonical" href="${ogUrl}" />`,
      `<meta property="og:type" content="video.movie" />`,
      `<meta property="og:site_name" content="MoviBunk" />`,
      `<meta property="og:url" content="${ogUrl}" />`,
      `<meta property="og:title" content="${ogTitle}" />`,
      `<meta property="og:description" content="${ogDesc}" />`,
      `<meta property="og:image" content="${ogImage}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${ogTitle}" />`,
      `<meta name="twitter:description" content="${ogDesc}" />`,
      `<meta name="twitter:image" content="${ogImage}" />`,
      `<script type="application/ld+json">${safeJsonLd(schemas)}</script>`,
    ].join('\n    ');

    const updatedHtml = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${ogTitle}</title>`)
      .replace(/<meta\s+name="description"[\s\S]*?\/>/gi, '')
      .replace(/<meta\s+name="keywords"[\s\S]*?\/>/gi, '')
      .replace(/<link\s+rel="canonical"[\s\S]*?\/>/gi, '')
      .replace(/<meta\s+property="og:[^"]+"[\s\S]*?\/>/gi, '')
      .replace(/<meta\s+name="twitter:[^"]+"[\s\S]*?\/>/gi, '')
      .replace('</head>', `    ${metaTags}\n  </head>`)
      .replace(
        '<div id="root"></div>',
        `<div id="root"><article><h1>${ogTitle}</h1><p>${ogDesc}</p><img src="${ogImage}" alt="${escapeHtml(movie.title)}" /></article></div>`,
      );

    const headers = new Headers(res.headers);
    headers.delete('content-length');
    return new Response(updatedHtml, {
      status: res.status,
      headers,
    });
  } catch {
    return res;
  }
}

export default async function handler(
  req: Request,
  context: EdgeContext,
): Promise<Response> {
  return handleMovieOg(req, context);
}
