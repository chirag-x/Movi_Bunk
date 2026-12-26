import type { AdConfig, AdSlotConfig } from '../../src/types/funnel';
import { AuthError, requireAdmin } from './lib/auth';
import {
  getAdConfig,
  saveAdConfig,
  type BlobStoreAdapter,
} from './lib/blobs';
import { isValidHttpsUrl } from './lib/driveUrl';
import { TokenError } from './lib/tokens';

function validateOptionalHttps(raw: unknown, label: string): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if (!val) return '';
  if (!isValidHttpsUrl(val)) {
    throw new Error(`${label} must be a valid https:// URL`);
  }
  return val;
}

export async function handleAdminAds(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  try {
    requireAdmin(req, options?.secret, options?.nowMs);

    if (req.method === 'GET') {
      const config = await getAdConfig(options?.store);
      return Response.json(config, { status: 200 });
    }

    if (req.method === 'PUT') {
      const body = (await req.json()) as Partial<AdConfig>;
      const cooldown = Number(body.popunderCooldownSeconds ?? 30);
      if (!Number.isFinite(cooldown) || cooldown < 1 || cooldown > 86400) {
        return Response.json(
          { error: 'Popunder cooldown must be between 1 and 86400 seconds' },
          { status: 400 },
        );
      }

      const rawSlots =
        body.slots && typeof body.slots === 'object' ? body.slots : {};
      const slots: Record<string, AdSlotConfig> = {};
      for (const [slotId, slotVal] of Object.entries(rawSlots)) {
        if (!slotId || !slotVal || typeof slotVal !== 'object') continue;
        slots[slotId.slice(0, 64)] = {
          enabled: slotVal.enabled !== false,
          scriptUrl: validateOptionalHttps(
            slotVal.scriptUrl,
            `${slotId} Script URL`,
          ),
          imageUrl: validateOptionalHttps(
            slotVal.imageUrl,
            `${slotId} Image URL`,
          ),
          clickUrl: validateOptionalHttps(
            slotVal.clickUrl,
            `${slotId} Click URL`,
          ),
        };
      }

      const next: AdConfig = {
        adsEnabled: body.adsEnabled !== false,
        popunderUrl: validateOptionalHttps(body.popunderUrl, 'Popunder URL'),
        directLinkUrl: validateOptionalHttps(
          body.directLinkUrl,
          'Direct Link URL',
        ),
        socialBarScriptUrl: validateOptionalHttps(
          body.socialBarScriptUrl,
          'Social Bar Script URL',
        ),
        popunderCooldownSeconds: Math.floor(cooldown),
        slots,
      };
      await saveAdConfig(next, options?.store);
      return Response.json(next, { status: 200 });
    }

    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  } catch (err) {
    if (err instanceof AuthError || err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      { error: err instanceof Error ? err.message : 'Ad config update failed' },
      { status: 400 },
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminAds(req);
}
