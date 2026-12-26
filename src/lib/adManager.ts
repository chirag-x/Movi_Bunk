import { useEffect, useState } from 'react';
import type { AdConfig } from '../types/funnel';

const POPUNDER_STORAGE_KEY = 'movibunk_last_popunder';

export const EMPTY_AD_CONFIG: AdConfig = {
  adsEnabled: true,
  popunderUrl: '',
  directLinkUrl: '',
  socialBarScriptUrl: '',
  popunderCooldownMinutes: 15,
  slots: {},
};

let cachedAdConfig: AdConfig | null = null;
let inFlightAdFetch: Promise<AdConfig> | null = null;

export async function fetchAdConfig(): Promise<AdConfig> {
  if (import.meta.env.MODE === 'test') {
    return EMPTY_AD_CONFIG;
  }
  if (cachedAdConfig) return cachedAdConfig;
  if (inFlightAdFetch) return inFlightAdFetch;

  inFlightAdFetch = (async () => {
    try {
      const res = await fetch('/api/ads', {
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) {
        return EMPTY_AD_CONFIG;
      }
      const parsed = (await res.json()) as AdConfig;
      cachedAdConfig = parsed;
      return parsed;
    } catch {
      return EMPTY_AD_CONFIG;
    } finally {
      inFlightAdFetch = null;
    }
  })();

  return inFlightAdFetch;
}

export function triggerPopunderOnce(
  popunderUrl: string,
  cooldownMinutes: number,
  nowMs: number = Date.now(),
): boolean {
  if (!popunderUrl) return false;
  try {
    const last = Number(window.localStorage.getItem(POPUNDER_STORAGE_KEY) ?? 0);
    const cooldownMs = Math.max(1, cooldownMinutes) * 60 * 1000;
    if (last && nowMs - last < cooldownMs) {
      return false;
    }
    window.localStorage.setItem(POPUNDER_STORAGE_KEY, String(nowMs));
    window.open(popunderUrl, '_blank', 'noopener,noreferrer');
    return true;
  } catch {
    return false;
  }
}

export function useAdConfig(): AdConfig {
  const [config, setConfig] = useState<AdConfig>(EMPTY_AD_CONFIG);

  useEffect(() => {
    let cancelled = false;
    void fetchAdConfig().then((data) => {
      if (!cancelled) setConfig(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (config.adsEnabled === false) return;
    const src = config.socialBarScriptUrl;
    if (!src || !src.startsWith('https://')) return;
    if (document.querySelector(`script[data-movibunk-ad="${src}"]`)) return;

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.movibunkAd = src;
    document.body.appendChild(script);
  }, [config.adsEnabled, config.socialBarScriptUrl]);

  return config;
}
