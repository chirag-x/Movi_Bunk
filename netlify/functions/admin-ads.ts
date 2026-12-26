import type { AdConfig } from '../../src/types/funnel';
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
      const cooldown = Number(body.popunderCooldownMinutes ?? 15);
      if (!Number.isFinite(cooldown) || cooldown < 1 || cooldown > 1440) {
        return Response.json(
          { error: 'Popunder cooldown must be between 1 and 1440 minutes' },
          { status: 400 },
        );
      }

      const next: AdConfig = {
        popunderUrl: validateOptionalHttps(body.popunderUrl, 'Popunder URL'),
        directLinkUrl: validateOptionalHttps(
          body.directLinkUrl,
          'Direct Link URL',
        ),
        socialBarScriptUrl: validateOptionalHttps(
          body.socialBarScriptUrl,
          'Social Bar Script URL',
        ),
        popunderCooldownMinutes: Math.floor(cooldown),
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
