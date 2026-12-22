import type { NextFunction, Request, Response } from 'express';
import { verifyFirebaseIdToken, type VerifiedFirebaseToken } from '../lib/firebase-admin.ts';
import { findUserById, getOrCreateFirebaseUser, type DbUser } from '../db/users.ts';
import { decodeAccessToken } from '../../server/auth.ts';

export interface AuthRequest extends Request {
  user?: VerifiedFirebaseToken;
  currentUser?: DbUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ detail: 'Authentication required. Please log in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ detail: 'Authentication required. Please log in.' });
    return;
  }

  // Fast path: check LectureMind university email/password HS256 session JWT first
  const payload = decodeAccessToken(token);
  if (payload && payload.sub) {
    const userId = Number.parseInt(String(payload.sub), 10);
    if (!Number.isFinite(userId)) {
      res.status(401).json({ detail: 'Invalid session token.' });
      return;
    }
    try {
      const user = await findUserById(userId);
      if (!user) {
        res.status(401).json({ detail: 'User account not found.' });
        return;
      }
      req.currentUser = user;
      next();
      return;
    } catch (error) {
      console.error('Error loading authenticated user:', error);
      res.status(500).json({ error: 'Database query failed. Please try again later.' });
      return;
    }
  }

  // Otherwise verify Firebase ID token (Google Sign-In) via Google JWKS + native crypto
  let decoded: VerifiedFirebaseToken | null = null;
  try {
    decoded = await verifyFirebaseIdToken(token);
  } catch {
    decoded = null;
  }

  if (!decoded) {
    res.status(401).json({ detail: 'Session expired or invalid token. Please log in again.' });
    return;
  }

  if (!decoded.email) {
    res.status(401).json({ detail: 'Google account must provide an email address.' });
    return;
  }

  try {
    req.user = decoded;
    req.currentUser = await getOrCreateFirebaseUser({
      uid: decoded.uid,
      email: decoded.email,
      fullName: decoded.name ?? null,
      emailVerified: Boolean(decoded.email_verified),
    });
    next();
  } catch (error) {
    console.error('Error syncing authenticated user:', error);
    res.status(500).json({ error: 'Database query failed. Please try again later.' });
  }
};
