import { getFunnelSettings, type BlobStoreAdapter } from './lib/blobs';
import {
  signFunnelToken,
  TokenError,
  verifyFunnelToken,
} from './lib/tokens';

/**
 * Advances Step 1 -> Step 2 or Step 2 -> Step 3 while enforcing
 * the admin-configured wait timer for that step.
 */
export async function handleFunnelStep(
  req: Request,
  options?: { store?: BlobStoreAdapter; secret?: string; nowMs?: number },
): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json()) as {
      token?: string;
      targetStep?: 2 | 3;
    };

    const nowMs = options?.nowMs ?? Date.now();
    const payload = verifyFunnelToken(body.token ?? '', options?.secret, nowMs);

    const expectedCurrentStep = body.targetStep === 3 ? 2 : 1;
    const nextStep = body.targetStep === 3 ? 3 : 2;

    if (payload.step !== expectedCurrentStep) {
      return Response.json(
        { error: 'Invalid download step order' },
        { status: 403 },
      );
    }

    const settings = await getFunnelSettings(options?.store);
    const requiredSeconds =
      expectedCurrentStep === 1
        ? settings.step1Seconds
        : settings.step2Seconds;
    const minWaitMs = requiredSeconds * 1000;
    const elapsed = nowMs - payload.iat;

    if (elapsed < minWaitMs) {
      const remainingSec = Math.ceil((minWaitMs - elapsed) / 1000);
      return Response.json(
        { error: `Please wait ${remainingSec}s before continuing.` },
        { status: 400 },
      );
    }

    const nextToken = signFunnelToken(
      {
        movieId: payload.movieId,
        movieTitle: payload.movieTitle,
        quality: payload.quality,
        size: payload.size,
        format: payload.format,
        step: nextStep,
      },
      options?.secret,
      nowMs,
    );

    return Response.json({ token: nextToken }, { status: 200 });
  } catch (err) {
    if (err instanceof TokenError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export default async function handler(req: Request): Promise<Response> {
  return handleFunnelStep(req);
}
