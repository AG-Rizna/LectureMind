import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface VerifiedFirebaseToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  iss: string;
  aud: string;
  exp: number;
  iat: number;
}

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

interface CachedJwks {
  keysByKid: Map<string, crypto.JsonWebKey>;
  expiresAtMs: number;
}

let cachedJwks: CachedJwks | null = null;

function resolveProjectId(): string | undefined {
  const fromEnv = (process.env['FIREBASE_PROJECT_ID'] || '').trim();
  if (fromEnv) return fromEnv;

  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];

  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { projectId?: string };
      if (parsed.projectId) return parsed.projectId;
    } catch {
      // Try next candidate
    }
  }

  return undefined;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const raw = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(raw) as T;
}

async function fetchGoogleJwk(kid: string, forceRefresh = false): Promise<crypto.JsonWebKey | null> {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAtMs > now) {
    const hit = cachedJwks.keysByKid.get(kid);
    if (hit) return hit;
  }

  const response = await fetch(GOOGLE_JWKS_URL, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${response.status}).`);
  }

  const body = (await response.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
  const keysByKid = new Map<string, crypto.JsonWebKey>();
  for (const jwk of body.keys || []) {
    if (jwk.kid) {
      keysByKid.set(jwk.kid, jwk);
    }
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const ttlSeconds = maxAgeMatch ? Math.min(Number.parseInt(maxAgeMatch[1], 10) || 3600, 21600) : 3600;

  cachedJwks = {
    keysByKid,
    expiresAtMs: now + ttlSeconds * 1000,
  };

  return keysByKid.get(kid) ?? null;
}

/**
 * Cryptographically verifies a Firebase Auth ID token using Google's official JWKS
 * endpoint and Node's built-in crypto module (zero firebase-admin/jwks-rsa dependency,
 * compatible with Node 18/20/22/24 and Vercel serverless runtimes).
 */
export async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseToken> {
  const projectId = resolveProjectId();
  if (!projectId) {
    throw new Error('Firebase project ID is not configured.');
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }
  const [headerB64, payloadB64, signatureB64] = parts;

  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid Firebase token header.');
  }

  const payload = decodeBase64UrlJson<Record<string, unknown>>(payloadB64);
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = Number(payload.exp);
  const iat = Number(payload.iat);
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  const iss = typeof payload.iss === 'string' ? payload.iss : '';
  const aud = typeof payload.aud === 'string' ? payload.aud : '';

  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (iss !== expectedIss) {
    throw new Error('Invalid Firebase token issuer.');
  }
  if (aud !== projectId) {
    throw new Error('Invalid Firebase token audience.');
  }
  if (!Number.isFinite(exp) || exp <= nowSec) {
    throw new Error('Firebase ID token has expired.');
  }
  if (!Number.isFinite(iat) || iat > nowSec + 300) {
    throw new Error('Invalid Firebase token issued-at time.');
  }
  if (!sub || sub.length > 128) {
    throw new Error('Invalid Firebase token subject.');
  }

  let jwk = await fetchGoogleJwk(header.kid, false);
  if (!jwk) {
    jwk = await fetchGoogleJwk(header.kid, true);
  }
  if (!jwk) {
    throw new Error('Matching Firebase signing key not found.');
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
  const signature = Buffer.from(signatureB64, 'base64url');
  const valid = crypto.verify('RSA-SHA256', signingInput, publicKey, signature);
  if (!valid) {
    throw new Error('Invalid Firebase token signature.');
  }

  return {
    uid: sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    email_verified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : undefined,
    iss,
    aud,
    exp,
    iat,
  };
}
