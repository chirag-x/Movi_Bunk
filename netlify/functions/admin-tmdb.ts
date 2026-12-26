import { AuthError, requireAdmin } from './lib/auth';
import { TokenError } from './lib/tokens';

interface TmdbResponse {
  id?: number;
  title?: string;
  release_date?: string;
  vote_average?: number;
  runtime?: number;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  original_language?: string;
  genres?: { name: string }[];
  credits?: {
    cast?: { name: string }[];
    crew?: { job: string; name: string }[];
  };
  images?: {
    backdrops?: { file_path?: string }[];
  };
  videos?: {
    results?: { site?: string; type?: string; key?: string }[];
  };
}

interface OmdbResponse {
  Response?: string;
  Title?: string;
  Year?: string;
  imdbRating?: string;
  Runtime?: string;
  Plot?: string;
  Director?: string;
  Actors?: string;
  Poster?: string;
  Genre?: string;
  Language?: string;
}

const GENRE_MAP: Record<string, string> = {
  action: 'action',
  thriller: 'thriller',
  'science fiction': 'sci-fi',
  'sci-fi': 'sci-fi',
  drama: 'drama',
  horror: 'horror',
  comedy: 'comedy',
};

const LANG_MAP: Record<string, string> = {
  en: 'english',
  english: 'english',
  hi: 'hindi',
  hindi: 'hindi',
  ta: 'tamil',
  tamil: 'tamil',
  te: 'telugu',
  telugu: 'telugu',
  ml: 'malayalam',
  malayalam: 'malayalam',
};

export function parseMovieLookupInput(raw: string):
  | { type: 'imdb'; id: string }
  | { type: 'tmdb'; id: string }
  | null {
  const trimmed = raw.trim();
  const imdbMatch = trimmed.match(/\b(tt\d{5,10})\b/i);
  if (imdbMatch?.[1]) {
    return { type: 'imdb', id: imdbMatch[1].toLowerCase() };
  }
  const tmdbUrlMatch = trimmed.match(/themoviedb\.org\/movie\/(\d+)/i);
  if (tmdbUrlMatch?.[1]) {
    return { type: 'tmdb', id: tmdbUrlMatch[1] };
  }
  if (/^\d+$/.test(trimmed)) {
    return { type: 'tmdb', id: trimmed };
  }
  return null;
}

async function fetchFromOmdb(
  imdbId: string,
  omdbKey: string,
  fetchFn: typeof fetch,
) {
  const res = await fetchFn(
    `https://www.omdbapi.com/?i=${encodeURIComponent(imdbId)}&apikey=${encodeURIComponent(omdbKey)}&plot=short`,
  );
  if (!res.ok) return null;
  const data = (await res.json()) as OmdbResponse;
  if (data.Response !== 'True' || !data.Title) return null;

  const releaseYear = Number((data.Year ?? '').slice(0, 4)) || 2026;
  const runtimeMinutes = Number(data.Runtime?.replace(/\D/g, '')) || 100;
  const rating = Number(data.imdbRating) || 7.0;
  const cast = (data.Actors ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter((c) => c && c !== 'N/A');
  const genres = (data.Genre ?? '')
    .split(',')
    .map((g) => GENRE_MAP[g.trim().toLowerCase()])
    .filter(Boolean);
  const langs = (data.Language ?? '')
    .split(',')
    .map((l) => LANG_MAP[l.trim().toLowerCase()])
    .filter(Boolean);

  return {
    title: data.Title,
    releaseYear,
    rating: Number(rating.toFixed(1)),
    runtimeMinutes,
    synopsis: data.Plot && data.Plot !== 'N/A' ? data.Plot : '',
    director: data.Director && data.Director !== 'N/A' ? data.Director : '',
    cast,
    posterUrl: data.Poster && data.Poster !== 'N/A' ? data.Poster : '',
    backdropUrl: data.Poster && data.Poster !== 'N/A' ? data.Poster : '',
    screenshots:
      data.Poster && data.Poster !== 'N/A' ? [data.Poster] : [],
    categories: Array.from(
      new Set([langs.includes('hindi') ? 'bollywood' : 'hollywood', ...genres]),
    ),
    languages: langs.length > 0 ? langs : ['english'],
  };
}

async function fetchFromImdbSuggestion(imdbId: string, fetchFn: typeof fetch) {
  const res = await fetchFn(
    `https://v3.sg.media-imdb.com/suggestion/t/${encodeURIComponent(imdbId)}.json`,
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    d?: {
      id?: string;
      l?: string;
      y?: number;
      s?: string;
      i?: { imageUrl?: string };
    }[];
  };

  const match = data.d?.find(
    (item) => item.id?.toLowerCase() === imdbId.toLowerCase(),
  );
  if (!match?.l) return null;

  const cast = (match.s ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);

  const fallbackImg = match.i?.imageUrl ?? '';

  return {
    title: match.l,
    releaseYear: match.y || 2026,
    rating: 7.5,
    runtimeMinutes: 110,
    synopsis: '',
    director: '',
    cast,
    posterUrl: fallbackImg,
    backdropUrl: fallbackImg,
    screenshots: fallbackImg ? [fallbackImg] : [],
    categories: ['hollywood'],
    languages: ['english'],
    notice:
      'TMDB is unreachable from your local network (browser-only VPN). Use a system-wide VPN / Cloudflare WARP (1.1.1.1) locally, or test on Netlify where TMDB works automatically.',
  };
}

export async function handleAdminTmdb(
  req: Request,
  options?: {
    secret?: string;
    tmdbApiKey?: string;
    omdbApiKey?: string;
    fetcher?: typeof fetch;
    nowMs?: number;
  },
): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    requireAdmin(req, options?.secret, options?.nowMs);

    const rawInput = new URL(req.url).searchParams.get('id') ?? '';
    const parsed = parseMovieLookupInput(rawInput);
    if (!parsed) {
      return Response.json(
        {
          error:
            'Enter a valid IMDb ID (e.g. tt1375666), IMDb URL, or TMDB ID (e.g. 27205).',
        },
        { status: 400 },
      );
    }

    const fetchFn = options?.fetcher ?? fetch;
    const omdbKey = options?.omdbApiKey ?? process.env.OMDB_API_KEY;
    const tmdbKey = options?.tmdbApiKey ?? process.env.TMDB_API_KEY;

    // 1. If IMDb ID/URL: prefer TMDB (gives 6 backdrops + YouTube trailer + full metadata), then OMDb, then IMDb suggestion
    if (parsed.type === 'imdb') {
      if (tmdbKey) {
        try {
          const findRes = await fetchFn(
            `https://api.themoviedb.org/3/find/${encodeURIComponent(parsed.id)}?api_key=${encodeURIComponent(tmdbKey)}&external_source=imdb_id`,
          );
          if (findRes.ok) {
            const findData = (await findRes.json()) as {
              movie_results?: { id?: number }[];
            };
            const foundId = findData.movie_results?.[0]?.id;
            if (foundId) {
              const tmdbRes = await fetchFn(
                `https://api.themoviedb.org/3/movie/${foundId}?api_key=${encodeURIComponent(tmdbKey)}&append_to_response=credits,images,videos&include_image_language=en,null`,
              );
              if (tmdbRes.ok) {
                const data = (await tmdbRes.json()) as TmdbResponse;
                return Response.json(mapTmdbData(data), { status: 200 });
              }
            }
          }
        } catch {
          // TMDB unreachable on this ISP/network; fall through to OMDb / IMDb
        }
      }

      if (omdbKey) {
        const omdbResult = await fetchFromOmdb(parsed.id, omdbKey, fetchFn);
        if (omdbResult) {
          return Response.json(omdbResult, { status: 200 });
        }
      }

      const directResult = await fetchFromImdbSuggestion(parsed.id, fetchFn);
      if (directResult) {
        return Response.json(directResult, { status: 200 });
      }

      return Response.json(
        { error: `Could not fetch details for IMDb ID ${parsed.id}` },
        { status: 404 },
      );
    }

    // 2. Numeric TMDB ID requires TMDB_API_KEY
    if (!tmdbKey) {
      return Response.json(
        {
          error:
            'TMDB_API_KEY is not set. Use an IMDb ID (e.g. tt1375666) or IMDb URL instead—no API key needed!',
        },
        { status: 400 },
      );
    }

    const tmdbRes = await fetchFn(
      `https://api.themoviedb.org/3/movie/${parsed.id}?api_key=${encodeURIComponent(tmdbKey)}&append_to_response=credits,images,videos&include_image_language=en,null`,
    );
    if (!tmdbRes.ok) {
      return Response.json(
        { error: `Movie not found (${tmdbRes.status}) for ID ${parsed.id}` },
        { status: 404 },
      );
    }

    const data = (await tmdbRes.json()) as TmdbResponse;
    return Response.json(mapTmdbData(data), { status: 200 });
  } catch (err) {
    if (err instanceof AuthError || err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      { error: 'Failed to fetch movie details' },
      { status: 500 },
    );
  }
}

function mapTmdbData(data: TmdbResponse) {
  const releaseYear = Number((data.release_date ?? '').slice(0, 4)) || 2026;
  const director = data.credits?.crew?.find((c) => c.job === 'Director')?.name;
  const cast = (data.credits?.cast ?? []).slice(0, 5).map((c) => c.name);
  const categories = Array.from(
    new Set([
      data.original_language === 'hi' ? 'bollywood' : 'hollywood',
      ...(data.genres ?? [])
        .map((g) => GENRE_MAP[g.name.toLowerCase()])
        .filter(Boolean),
    ]),
  );
  const lang = LANG_MAP[data.original_language ?? 'en'] ?? 'english';

  const backdrops = (data.images?.backdrops ?? [])
    .map((b) => b.file_path)
    .filter((p): p is string => Boolean(p))
    .slice(0, 6)
    .map((p) => `https://image.tmdb.org/t/p/w1280${p}`);

  const fallbackBackdrop = data.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}`
    : data.poster_path
      ? `https://image.tmdb.org/t/p/w500${data.poster_path}`
      : '';

  const trailer =
    data.videos?.results?.find(
      (v) => v.site === 'YouTube' && v.type === 'Trailer' && v.key,
    ) ?? data.videos?.results?.find((v) => v.site === 'YouTube' && v.key);

  return {
    title: data.title ?? '',
    releaseYear,
    rating: Number((data.vote_average ?? 7.0).toFixed(1)),
    runtimeMinutes: data.runtime ?? 100,
    synopsis: data.overview ?? '',
    director: director ?? '',
    cast,
    posterUrl: data.poster_path
      ? `https://image.tmdb.org/t/p/w500${data.poster_path}`
      : '',
    backdropUrl: fallbackBackdrop,
    trailerUrl: trailer?.key
      ? `https://www.youtube.com/watch?v=${trailer.key}`
      : '',
    screenshots:
      backdrops.length > 0
        ? backdrops
        : fallbackBackdrop
          ? [fallbackBackdrop]
          : [],
    categories,
    languages: [lang],
  };
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminTmdb(req);
}
