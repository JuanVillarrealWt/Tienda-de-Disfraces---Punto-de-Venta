import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'emily_pos_admin';

function getSecret(): string {
  return process.env.AUTH_SECRET || 'disfraces-emily-pos-local-secret';
}

export function getExpectedPin(): string {
  return process.env.ADMIN_PIN || '1234';
}

function signToken(payload: string): string {
  const hmac = crypto.createHmac('sha256', getSecret());
  hmac.update(payload);
  return `${payload}.${hmac.digest('hex')}`;
}

export function verifySignedToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = signToken(payload).split('.')[1];
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySignedToken(token);
}

export function createAdminSessionCookieValue(): string {
  return signToken(`admin:${Date.now()}`);
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
