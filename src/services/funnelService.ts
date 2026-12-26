import type {
  FunnelCompleteResponse,
  FunnelSettings,
  FunnelStartResponse,
} from '../types/funnel';
import type { QualityOption } from '../types/movie';

const DEFAULT_SETTINGS: FunnelSettings = {
  step1Seconds: 10,
  step2Seconds: 10,
  step3Seconds: 10,
  step4Seconds: 10,
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('Download service is temporarily unavailable.');
  }

  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error ?? `Request failed (${response.status})`);
  }
  return data;
}

export async function fetchFunnelSettings(): Promise<FunnelSettings> {
  try {
    const res = await fetch('/api/settings', {
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return DEFAULT_SETTINGS;
    }
    return (await res.json()) as FunnelSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function startFunnel(
  movieId: string,
  quality: QualityOption,
): Promise<FunnelStartResponse> {
  return postJson<FunnelStartResponse>('/api/funnel-start', {
    movieId,
    quality,
  });
}

export async function advanceFunnelStep(
  token: string,
  targetStep: 2 | 3,
): Promise<FunnelStartResponse> {
  return postJson<FunnelStartResponse>('/api/funnel-step', {
    token,
    targetStep,
  });
}

export async function selectFunnelMirror(
  token: string,
  mirrorIndex: 0 | 1,
): Promise<FunnelStartResponse> {
  return postJson<FunnelStartResponse>('/api/funnel-mirror', {
    token,
    mirrorIndex,
  });
}

export async function completeFunnel(
  token: string,
): Promise<FunnelCompleteResponse> {
  return postJson<FunnelCompleteResponse>('/api/funnel-complete', { token });
}
