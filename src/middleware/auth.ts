import { NextFunction, Request, Response } from 'express';
import { getOrCreateUser } from '../db/users.ts';
import { getAuthConfigStatus, verifyAdminToken } from '../lib/admin-auth.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthUser {
  uid: string;
  email: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const config = await getAuthConfigStatus();
    if (!config.configured) {
      return res.status(401).json({ error: 'Unauthorized: Admin account not configured' });
    }

    const customSession = verifyAdminToken(token);
    if (customSession) {
      if (customSession.email !== config.email) {
        return res.status(403).json({ error: 'Forbidden: Email tidak diizinkan.' });
      }
      await getOrCreateUser(customSession.uid, customSession.email);
      req.user = { uid: customSession.uid, email: customSession.email };
      return next();
    }

    const decodedToken = await adminAuth.verifyIdToken(token);
    const firebaseEmail = (decodedToken.email || '').trim().toLowerCase();
    if (!firebaseEmail || firebaseEmail !== config.email) {
      return res.status(403).json({ error: 'Forbidden: Email tidak diizinkan.' });
    }

    await getOrCreateUser('owner-admin', firebaseEmail);
    req.user = { uid: 'owner-admin', email: firebaseEmail };
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};
