import crypto from 'node:crypto';
import type { FunnelStep, FunnelTokenPayload } from '../../../src/types/funnel';
import type { QualityOption, VideoFormat } from '../../../src/types/movie';

const TOKEN_TTL_MS = 15 * 60 * 1000;

export class TokenError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export function getTokenSecret(overrideSecret?: string): string {
  const secret = overrideSecret ?? process.env.TOKEN_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new TokenError(
      'Server misconfiguration: TOKEN_SECRET is missing or too short',
      500,
    );
  }
  return secret;
}

export interface SignTokenInput {
  movieId: string;
  movieTitle?: string;
  quality: QualityOption;
  size?: string;
  format?: VideoFormat;
  mirrorIndex?: 0 | 1;
  step: FunnelStep;
}

export function signFunnelToken(
  input: SignTokenInput,
  secretOverride?: string,
  nowMs: number = Date.now(),
): string {
  const secret = getTokenSecret(secretOverride);
  const payload: FunnelTokenPayload = {
    movieId: input.movieId,
    ...(input.movieTitle ? { movieTitle: input.movieTitle } : {}),
    quality: input.quality,
    ...(input.size ? { size: input.size } : {}),
    ...(input.format ? { format: input.format } : {}),
    ...(input.mirrorIndex !== undefined
      ? { mirrorIndex: input.mirrorIndex }
      : {}),
    step: input.step,
    iat: nowMs,
    exp: nowMs + TOKEN_TTL_MS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

export function verifyFunnelToken(
  token: string,
  secretOverride?: string,
  nowMs: number = Date.now(),
): FunnelTokenPayload {
  if (!token || typeof token !== 'string') {
    throw new TokenError('Missing funnel token', 401);
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    throw new TokenError('Malformed funnel token', 401);
  }

  const [encodedPayload, providedSig] = parts;
  const secret = getTokenSecret(secretOverride);

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new TokenError('Invalid funnel token signature', 401);
  }

  let payload: FunnelTokenPayload;
  try {
    const json = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    payload = JSON.parse(json) as FunnelTokenPayload;
  } catch {
    throw new TokenError('Corrupt funnel token payload', 401);
  }

  if (typeof payload.exp !== 'number' || nowMs > payload.exp) {
    throw new TokenError('Funnel token has expired. Please start again.', 401);
  }

  return payload;
}
