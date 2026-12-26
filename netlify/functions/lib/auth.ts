import crypto from 'node:crypto';
import { getTokenSecret } from './tokens';

const SESSION_COOKIE_NAME = 'admin_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

interface AdminSessionPayload {
  role: 'admin';
  iat: number;
  exp: number;
}

export function verifyAdminPassword(
  submitted: string,
  expectedOverride?: string,
): boolean {
  const expected = expectedOverride ?? process.env.ADMIN_PASSWORD;
  if (!expected || !submitted) return false;

  const submittedHash = crypto.createHash('sha256').update(submitted).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(submittedHash, expectedHash);
}

export function signAdminSession(
  secretOverride?: string,
  nowMs: number = Date.now(),
): string {
  const secret = getTokenSecret(secretOverride);
  const payload: AdminSessionPayload = {
    role: 'admin',
    iat: nowMs,
    exp: nowMs + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSession(
  token: string,
  secretOverride?: string,
  nowMs: number = Date.now(),
): AdminSessionPayload {
  if (!token) throw new AuthError('Missing admin session', 401);

  const parts = token.split('.');
  if (parts.length !== 2) throw new AuthError('Invalid admin session', 401);

  const [encoded, providedSig] = parts;
  const secret = getTokenSecret(secretOverride);
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AuthError('Invalid admin session signature', 401);
  }

  let payload: AdminSessionPayload;
  try {
    payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as AdminSessionPayload;
  } catch {
    throw new AuthError('Corrupt admin session', 401);
  }

  if (payload.role !== 'admin' || nowMs > payload.exp) {
    throw new AuthError('Admin session expired', 401);
  }

  return payload;
}

export function parseCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function requireAdmin(
  req: Request,
  secretOverride?: string,
  nowMs?: number,
): AdminSessionPayload {
  const token = parseCookie(req, SESSION_COOKIE_NAME);
  if (!token) {
    throw new AuthError('Admin authentication required', 401);
  }
  return verifyAdminSession(token, secretOverride, nowMs);
}

export function buildSessionCookie(token: string, req: Request): string {
  const isHttps = new URL(req.url).protocol === 'https:';
  const secureFlag = isHttps ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secureFlag}`;
}

export function buildClearCookie(req: Request): string {
  const isHttps = new URL(req.url).protocol === 'https:';
  const secureFlag = isHttps ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`;
}
