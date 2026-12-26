import crypto from 'node:crypto';
import type { DownloadEntry, Movie } from '../../../src/types/movie';

export class ValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function isValidHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Normalizes common Google Drive share links into direct download links:
 * https://drive.google.com/uc?export=download&id=<FILE_ID>
 */
export function normalizeDriveUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!isValidHttpsUrl(trimmed)) {
    throw new ValidationError(`Invalid HTTPS URL: ${trimmed}`, 400);
  }

  const parsed = new URL(trimmed);
  if (!parsed.hostname.includes('drive.google.com')) {
    return trimmed;
  }

  // Pattern 1: /file/d/<ID>/view or /file/d/<ID>/...
  const filePathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${filePathMatch[1]}`;
  }

  // Pattern 2: ?id=<ID> (e.g. /open?id=<ID> or /uc?id=<ID>)
  const idParam = parsed.searchParams.get('id');
  if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
    return `https://drive.google.com/uc?export=download&id=${idParam}`;
  }

  return trimmed;
}

/**
 * Converts Google Drive image share links into direct embeddable thumbnail URLs
 * while leaving ImgBB / Cloudinary / GitHub URLs untouched.
 */
export function normalizeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!isValidHttpsUrl(trimmed)) {
    throw new ValidationError(`Invalid HTTPS image URL: ${trimmed}`, 400);
  }
  const parsed = new URL(trimmed);
  if (!parsed.hostname.includes('drive.google.com')) {
    return trimmed;
  }
  const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  const id = fileMatch?.[1] ?? parsed.searchParams.get('id');
  if (id && /^[a-zA-Z0-9_-]+$/.test(id)) {
    return `https://drive.google.com/thumbnail?id=${id}&sz=w1200`;
  }
  return trimmed;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function validateAndNormalizeMovie(
  raw: Partial<Movie>,
  existingMovies: Movie[],
  editingId?: string,
): Movie {
  const title = raw.title?.trim();
  if (!title) throw new ValidationError('Title is required');

  const releaseYear = Number(raw.releaseYear);
  if (!Number.isInteger(releaseYear) || releaseYear < 1900 || releaseYear > 2100) {
    throw new ValidationError('Valid releaseYear (1900-2100) is required');
  }

  const rating = Number(raw.rating ?? 7.0);
  const runtimeMinutes = Number(raw.runtimeMinutes ?? 90);
  const synopsis = raw.synopsis?.trim() || 'No synopsis provided.';

  const posterUrl = normalizeImageUrl(raw.posterUrl?.trim() ?? '');
  const backdropUrl = normalizeImageUrl(
    raw.backdropUrl?.trim() || raw.posterUrl?.trim() || '',
  );

  const rawScreenshots = (raw.screenshots ?? [])
    .map((s) => s.trim())
    .filter(Boolean);
  if (rawScreenshots.length === 0) {
    throw new ValidationError('At least 1 valid HTTPS screenshot URL is required');
  }
  const screenshots = rawScreenshots.map(normalizeImageUrl);

  const rawTrailer = raw.trailerUrl?.trim();
  if (rawTrailer && !isValidHttpsUrl(rawTrailer)) {
    throw new ValidationError('trailerUrl must be a valid HTTPS URL');
  }

  const downloadsRaw = raw.downloads ?? [];
  if (downloadsRaw.length === 0) {
    throw new ValidationError('At least 1 quality download entry is required');
  }

  const downloads: DownloadEntry[] = downloadsRaw.map((dl) => {
    const mirrorA = dl.mirrors?.[0]?.trim();
    const mirrorB = dl.mirrors?.[1]?.trim();

    if (!mirrorA && !mirrorB) {
      return {
        quality: dl.quality,
        size: dl.size.trim() || 'Unknown',
        format: dl.format === 'MKV' ? 'MKV' : 'MP4',
      };
    }

    const normalizedA = mirrorA
      ? normalizeDriveUrl(mirrorA)
      : normalizeDriveUrl(mirrorB!);
    const normalizedB = mirrorB ? normalizeDriveUrl(mirrorB) : normalizedA;

    return {
      quality: dl.quality,
      size: dl.size.trim() || 'Unknown',
      format: dl.format === 'MKV' ? 'MKV' : 'MP4',
      mirrors: [normalizedA, normalizedB],
    };
  });

  const slug = raw.slug?.trim() ? slugify(raw.slug) : slugify(`${title}-${releaseYear}`);
  if (!slug) throw new ValidationError('Could not generate a valid slug');

  const duplicateMovie = existingMovies.find(
    (m) => m.slug === slug && m.id !== editingId,
  );
  if (duplicateMovie) {
    throw new ValidationError(
      `Slug "${slug}" is already used by "${duplicateMovie.title}". Change the Slug (URL) field (e.g. ${slug}-2) and try again.`,
      409,
    );
  }

  const existing = editingId
    ? existingMovies.find((m) => m.id === editingId)
    : undefined;

  return {
    id: editingId ?? raw.id ?? `mov-${crypto.randomUUID().slice(0, 8)}`,
    title,
    slug,
    releaseYear,
    rating: Number.isFinite(rating) ? rating : 7.0,
    runtimeMinutes: Number.isFinite(runtimeMinutes) ? runtimeMinutes : 90,
    synopsis,
    director: raw.director?.trim() || undefined,
    cast: raw.cast?.map((c) => c.trim()).filter(Boolean),
    audioTracks: raw.audioTracks?.map((a) => a.trim()).filter(Boolean),
    subtitles: raw.subtitles?.map((s) => s.trim()).filter(Boolean),
    categories: (raw.categories ?? []).map((c) => c.trim().toLowerCase()).filter(Boolean),
    languages: (raw.languages ?? []).map((l) => l.trim().toLowerCase()).filter(Boolean),
    isTrending: Boolean(raw.isTrending),
    posterUrl,
    backdropUrl,
    ...(rawTrailer ? { trailerUrl: rawTrailer } : {}),
    screenshots,
    downloads,
    downloadCount: existing?.downloadCount ?? raw.downloadCount ?? 0,
    createdAt: existing?.createdAt ?? raw.createdAt ?? new Date().toISOString(),
  };
}
