import { Router, Request, Response } from 'express';
import { auth, db } from '../config/firebase';

const router = Router();

// Verifies the Admin SDK is connected and Firestore is reachable
router.get('/firebase', async (_req: Request, res: Response) => {
  try {
    // Test 1: List up to 1 user from Firebase Auth
    const usersResult = await auth.listUsers(1);

    // Test 2: Try reading the 'users' collection (top-level)
    const usersSnap = await db.collection('users').limit(1).get();

    res.json({
      status: 'ok',
      firebase: {
        authConnected: true,
        firestoreConnected: true,
        sampleAuthUserCount: usersResult.users.length,
        sampleFirestoreDocCount: usersSnap.size,
      },
    });
  } catch (err: any) {
    console.error('❌ Firebase test failed:', err);
    res.status(500).json({
      status: 'error',
      message: err.message,
      code: err.code,
    });
  }
});

export default router;