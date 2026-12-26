import { getStore } from '@netlify/blobs';
import type {
  AdConfig,
  AdSlotConfig,
  FunnelSettings,
  MovieRequest,
} from '../../../src/types/funnel';
import type { Movie } from '../../../src/types/movie';

export interface BlobStoreAdapter {
  get(key: string, options?: { type: 'json' }): Promise<unknown>;
  setJSON(key: string, value: unknown): Promise<unknown>;
}

const STORE_NAME = 'movies-catalog';
const CATALOG_KEY = 'catalog.json';
const SETTINGS_KEY = 'settings.json';
const REPORTS_KEY = 'reports.json';
const REQUESTS_KEY = 'requests.json';
const ADS_KEY = 'ads.json';

export const DEFAULT_AD_CONFIG: AdConfig = {
  adsEnabled: true,
  popunderUrl: '',
  directLinkUrl: '',
  socialBarScriptUrl: '',
  popunderCooldownSeconds: 30,
  slots: {},
};

export interface BrokenLinkReport {
  movieId: string;
  slug: string;
  title: string;
  count: number;
  lastReportedAt: string;
}

export const DEFAULT_FUNNEL_SETTINGS: FunnelSettings = {
  step1Seconds: 10,
  step2Seconds: 10,
  step3Seconds: 10,
  step4Seconds: 10,
  telegramUrl: '',
  whatsappUrl: '',
};

export function getCatalogStore(): BlobStoreAdapter {
  return getStore(STORE_NAME) as unknown as BlobStoreAdapter;
}

export async function getCatalog(
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<Movie[]> {
  const data = await store.get(CATALOG_KEY, { type: 'json' });
  if (!Array.isArray(data)) {
    return [];
  }
  return data as Movie[];
}

export async function saveCatalog(
  movies: Movie[],
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<void> {
  await store.setJSON(CATALOG_KEY, movies);
}

export async function getFunnelSettings(
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<FunnelSettings> {
  const data = (await store.get(SETTINGS_KEY, {
    type: 'json',
  })) as Partial<FunnelSettings> | null;
  if (!data || typeof data !== 'object') {
    return { ...DEFAULT_FUNNEL_SETTINGS };
  }
  const clamp = (val: unknown, fallback: number) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 && n <= 60 ? Math.floor(n) : fallback;
  };
  return {
    step1Seconds: clamp(data.step1Seconds, DEFAULT_FUNNEL_SETTINGS.step1Seconds),
    step2Seconds: clamp(data.step2Seconds, DEFAULT_FUNNEL_SETTINGS.step2Seconds),
    step3Seconds: clamp(data.step3Seconds, DEFAULT_FUNNEL_SETTINGS.step3Seconds),
    step4Seconds: clamp(data.step4Seconds, DEFAULT_FUNNEL_SETTINGS.step4Seconds),
    telegramUrl: typeof data.telegramUrl === 'string' ? data.telegramUrl : '',
    whatsappUrl: typeof data.whatsappUrl === 'string' ? data.whatsappUrl : '',
  };
}

export async function saveFunnelSettings(
  settings: FunnelSettings,
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<void> {
  await store.setJSON(SETTINGS_KEY, settings);
}

export async function getReports(
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<BrokenLinkReport[]> {
  const data = await store.get(REPORTS_KEY, { type: 'json' });
  return Array.isArray(data) ? (data as BrokenLinkReport[]) : [];
}

export async function addReport(
  movieId: string,
  slug: string,
  title: string,
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<BrokenLinkReport[]> {
  const reports = await getReports(store);
  const existing = reports.find((r) => r.movieId === movieId);
  const nowIso = new Date().toISOString();
  const next = existing
    ? reports.map((r) =>
        r.movieId === movieId
          ? { ...r, count: r.count + 1, lastReportedAt: nowIso }
          : r,
      )
    : [{ movieId, slug, title, count: 1, lastReportedAt: nowIso }, ...reports];
  await store.setJSON(REPORTS_KEY, next);
  return next;
}

export async function clearReport(
  movieId: string,
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<BrokenLinkReport[]> {
  const reports = await getReports(store);
  const next = reports.filter((r) => r.movieId !== movieId);
  await store.setJSON(REPORTS_KEY, next);
  return next;
}

export async function getMovieRequests(
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<MovieRequest[]> {
  const data = await store.get(REQUESTS_KEY, { type: 'json' });
  return Array.isArray(data) ? (data as MovieRequest[]) : [];
}

export async function addMovieRequest(
  input: {
    title: string;
    year?: string;
    language?: string;
    notes?: string;
  },
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<MovieRequest[]> {
  const requests = await getMovieRequests(store);
  const entry: MovieRequest = {
    id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title,
    year: input.year || undefined,
    language: input.language || undefined,
    notes: input.notes || undefined,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...requests].slice(0, 200);
  await store.setJSON(REQUESTS_KEY, next);
  return next;
}

export async function deleteMovieRequest(
  id: string,
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<MovieRequest[]> {
  const requests = await getMovieRequests(store);
  const next = requests.filter((r) => r.id !== id);
  await store.setJSON(REQUESTS_KEY, next);
  return next;
}

export async function getAdConfig(
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<AdConfig> {
  const data = (await store.get(ADS_KEY, {
    type: 'json',
  })) as Partial<AdConfig> | null;
  if (!data || typeof data !== 'object') {
    return { ...DEFAULT_AD_CONFIG };
  }
  const rawSeconds = Number(data.popunderCooldownSeconds);
  const legacyMinutes = Number(
    (data as { popunderCooldownMinutes?: unknown }).popunderCooldownMinutes,
  );
  const cooldownSeconds =
    Number.isFinite(rawSeconds) && rawSeconds >= 1 && rawSeconds <= 86400
      ? Math.floor(rawSeconds)
      : Number.isFinite(legacyMinutes) &&
          legacyMinutes >= 1 &&
          legacyMinutes <= 1440
        ? Math.floor(legacyMinutes * 60)
        : DEFAULT_AD_CONFIG.popunderCooldownSeconds;
  const rawSlots =
    data.slots && typeof data.slots === 'object'
      ? (data.slots as Record<string, Partial<AdSlotConfig>>)
      : {};
  const slots: Record<string, AdSlotConfig> = {};
  for (const [key, val] of Object.entries(rawSlots)) {
    if (val && typeof val === 'object') {
      slots[key] = {
        enabled: val.enabled !== false,
        scriptUrl: typeof val.scriptUrl === 'string' ? val.scriptUrl : '',
        imageUrl: typeof val.imageUrl === 'string' ? val.imageUrl : '',
        clickUrl: typeof val.clickUrl === 'string' ? val.clickUrl : '',
      };
    }
  }
  return {
    adsEnabled: data.adsEnabled !== false,
    popunderUrl: typeof data.popunderUrl === 'string' ? data.popunderUrl : '',
    directLinkUrl:
      typeof data.directLinkUrl === 'string' ? data.directLinkUrl : '',
    socialBarScriptUrl:
      typeof data.socialBarScriptUrl === 'string'
        ? data.socialBarScriptUrl
        : '',
    popunderCooldownSeconds: cooldownSeconds,
    slots,
  };
}

export async function saveAdConfig(
  config: AdConfig,
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<void> {
  await store.setJSON(ADS_KEY, config);
}

function countKey(movieId: string): string {
  return `counts/${movieId}`;
}

export async function getDownloadCount(
  movieId: string,
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<number> {
  const data = (await store.get(countKey(movieId), { type: 'json' })) as {
    downloadCount?: number;
  } | null;
  return typeof data?.downloadCount === 'number' ? data.downloadCount : 0;
}

export async function incrementDownloadCount(
  movieId: string,
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<number> {
  const current = await getDownloadCount(movieId, store);
  const next = current + 1;
  await store.setJSON(countKey(movieId), { downloadCount: next });
  return next;
}

export async function getAllDownloadCounts(
  movieIds: string[],
  store: BlobStoreAdapter = getCatalogStore(),
): Promise<Record<string, number>> {
  const entries = await Promise.all(
    movieIds.map(async (id) => [id, await getDownloadCount(id, store)] as const),
  );
  return Object.fromEntries(entries);
}

/**
 * Strips raw Google Drive mirror URLs from public catalog responses
 * so visitors cannot bypass the 4-step download funnel.
 */
export function sanitizeMoviesForPublic(
  movies: Movie[],
  counts: Record<string, number>,
): Movie[] {
  return movies.map((movie) => ({
    ...movie,
    downloadCount: counts[movie.id] ?? movie.downloadCount ?? 0,
    downloads: movie.downloads.map((dl) => ({
      quality: dl.quality,
      size: dl.size,
      format: dl.format,
    })),
  }));
}
