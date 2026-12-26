import type { FunnelSettings } from '../../src/types/funnel';
import { AuthError, requireAdmin } from './lib/auth';
import {
  getFunnelSettings,
  saveFunnelSettings,
  type BlobStoreAdapter,
} from './lib/blobs';
import { TokenError } from './lib/tokens';

function validateSeconds(val: unknown, label: string): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > 60) {
    throw new Error(`${label} must be between 0 and 60 seconds`);
  }
  return Math.floor(n);
}

export async function handleAdminSettings(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  try {
    requireAdmin(req, options?.secret, options?.nowMs);

    if (req.method === 'GET') {
      const settings = await getFunnelSettings(options?.store);
      return Response.json(settings, { status: 200 });
    }

    if (req.method === 'PUT') {
      const body = (await req.json()) as Partial<FunnelSettings>;
      const next: FunnelSettings = {
        step1Seconds: validateSeconds(body.step1Seconds, 'Step 1 timer'),
        step2Seconds: validateSeconds(body.step2Seconds, 'Step 2 timer'),
        step3Seconds: validateSeconds(body.step3Seconds, 'Step 3 timer'),
        step4Seconds: validateSeconds(body.step4Seconds, 'Step 4 timer'),
      };
      await saveFunnelSettings(next, options?.store);
      return Response.json(next, { status: 200 });
    }

    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  } catch (err) {
    if (err instanceof AuthError || err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      { error: err instanceof Error ? err.message : 'Settings update failed' },
      { status: 400 },
    );
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleAdminSettings(req);
}
