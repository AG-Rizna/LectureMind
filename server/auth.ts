import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { and, count, eq, inArray } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import { apiUsageLogs } from '../src/db/schema.ts';
import type { DbUser } from '../src/db/users.ts';

const configuredJwtSecret = (process.env.JWT_SECRET || '').trim();
if (!configuredJwtSecret && (process.env.VERCEL || process.env.NODE_ENV === 'production')) {
  console.warn(
    'Warning: JWT_SECRET is not set. Sessions will be invalidated across restarts and serverless cold starts.',
  );
}
const JWT_SECRET = configuredJwtSecret || crypto.randomBytes(32).toString('hex');
const ACCESS_TOKEN_EXPIRE_SECONDS = 1440 * 60;

export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function hashPassword(password: string): string {
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(password, salt);
}

export function verifyPassword(plainPassword: string, passwordHash: string): boolean {
  try {
    return bcrypt.compareSync(plainPassword, passwordHash);
  } catch {
    return false;
  }
}

export function createAccessToken(subject: number, extraClaims: Record<string, unknown> = {}): string {
  return jwt.sign({ sub: String(subject), ...extraClaims }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: ACCESS_TOKEN_EXPIRE_SECONDS,
  });
}

export function decodeAccessToken(token: string): Record<string, unknown> | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    return typeof decoded === 'object' && decoded !== null
      ? (decoded as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export async function getDailyOperationUsage(
  userId: number,
  operations: string[],
): Promise<number> {
  if (operations.length === 0) return 0;
  try {
    const today = todayDateString();
    const [row] = await db
      .select({ total: count() })
      .from(apiUsageLogs)
      .where(
        and(
          eq(apiUsageLogs.userId, userId),
          eq(apiUsageLogs.usageDate, today),
          inArray(apiUsageLogs.operation, operations),
        ),
      );
    return Number(row?.total ?? 0);
  } catch (error) {
    console.error('Error computing daily operation usage:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function buildUserOut(user: DbUser) {
  const dailyUsed = await getDailyOperationUsage(user.id, ['summarize']);
  const dailyLimit = Number.parseInt(process.env.DAILY_SUMMARY_LIMIT_PER_USER || '0', 10) || 0;
  return {
    id: user.id,
    full_name: user.fullName,
    registration_no: user.registrationNo ?? '',
    email: user.email,
    role: user.role,
    daily_limit: dailyLimit,
    daily_used: dailyUsed,
    daily_remaining: dailyLimit > 0 ? Math.max(0, dailyLimit - dailyUsed) : null,
    created_at: user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt),
  };
}

const rateBuckets = new Map<string, number[]>();

export function rateLimit(scope: string, maxRequests: number, windowSeconds: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'local';
    const key = `${scope}:${ip}`;
    const now = Date.now();
    const cutoff = now - windowSeconds * 1000;
    const timestamps = (rateBuckets.get(key) || []).filter((t) => t > cutoff);
    if (timestamps.length >= maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded',
        detail: 'Too many requests in a short time. Please wait a moment and try again.',
      });
      return;
    }
    timestamps.push(now);
    rateBuckets.set(key, timestamps);
    next();
  };
}
