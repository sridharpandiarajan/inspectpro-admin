import { Request, Response, NextFunction } from 'express';
import { auth, db } from '../config/firebase';

// Extend Express Request to carry the verified user
declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        email?: string;
        isAdmin: boolean;
      };
    }
  }
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // 1️⃣ Extract Bearer token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Missing or malformed Authorization header',
      });
    }

    const idToken = authHeader.split('Bearer ')[1];
    if (!idToken) {
      return res.status(401).json({ error: 'Missing ID token' });
    }

    // 2️⃣ Verify the token with Firebase Admin SDK
    let decoded;
    try {
      decoded = await auth.verifyIdToken(idToken);
    } catch (err: any) {
      console.warn('Token verification failed:', err.code);
      return res.status(401).json({
        error: 'Invalid or expired token',
        code: err.code,
      });
    }

    // 3️⃣ Look up user in Firestore to check isAdmin flag
    const userDoc = await db.collection('users').doc(decoded.uid).get();

    if (!userDoc.exists) {
      return res.status(403).json({
        error: 'User profile not found',
      });
    }

    const userData = userDoc.data();
    const isAdmin = userData?.isAdmin === true;

    if (!isAdmin) {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    // 4️⃣ All checks passed
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      isAdmin: true,
    };

    next();
  } catch (err: any) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ error: 'Auth middleware failed' });
  }
}