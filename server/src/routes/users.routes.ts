import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';
import {
  listAllUsers,
  getUserById,
  setUserDisabled,
  setUserAdminFlag,
  deleteUser,
} from '../services/user.service';

const router = Router();

// All routes here require admin
router.use(requireAdmin);

/**
 * GET /api/users — list all users
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const users = await listAllUsers();
    res.json({ status: 'ok', users, total: users.length });
  } catch (err: any) {
    console.error('listAllUsers failed:', err);
    res.status(500).json({ error: 'Failed to list users', message: err.message });
  }
});

/**
 * GET /api/users/:uid — get one user's details
 */
router.get('/:uid', async (req: Request<{ uid: string }>, res: Response) => {
  try {
    const { uid } = req.params;
    const user = await getUserById(uid);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ status: 'ok', user });
  } catch (err: any) {
    console.error('getUserById failed:', err);
    res.status(500).json({ error: 'Failed to fetch user', message: err.message });
  }
});

/**
 * PATCH /api/users/:uid/disabled — disable or enable account
 * Body: { disabled: boolean }
 */
router.patch('/:uid/disabled', async (req: Request<{ uid: string }>, res: Response) => {
  try {
    const { uid } = req.params;
    const { disabled } = req.body;

    if (typeof disabled !== 'boolean') {
      return res.status(400).json({ error: 'disabled must be a boolean' });
    }

    if (uid === req.user?.uid) {
      return res.status(400).json({ error: 'Cannot modify your own account' });
    }

    await setUserDisabled(uid, disabled);
    res.json({ status: 'ok', uid, disabled });
  } catch (err: any) {
    console.error('setUserDisabled failed:', err);
    res.status(500).json({ error: 'Failed to update user', message: err.message });
  }
});

/**
 * PATCH /api/users/:uid/admin — set isAdmin flag
 * Body: { isAdmin: boolean }
 */
router.patch('/:uid/admin', async (req: Request<{ uid: string }>, res: Response) => {
  try {
    const { uid } = req.params;
    const { isAdmin } = req.body;

    if (typeof isAdmin !== 'boolean') {
      return res.status(400).json({ error: 'isAdmin must be a boolean' });
    }

    if (uid === req.user?.uid && isAdmin === false) {
      return res.status(400).json({ error: 'Cannot demote yourself' });
    }

    await setUserAdminFlag(uid, isAdmin);
    res.json({ status: 'ok', uid, isAdmin });
  } catch (err: any) {
    console.error('setUserAdminFlag failed:', err);
    res.status(500).json({ error: 'Failed to update admin flag', message: err.message });
  }
});

/**
 * DELETE /api/users/:uid — delete user
 */
router.delete('/:uid', async (req: Request<{ uid: string }>, res: Response) => {
  try {
    const { uid } = req.params;

    if (uid === req.user?.uid) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    await deleteUser(uid);
    res.json({ status: 'ok', uid, deleted: true });
  } catch (err: any) {
    console.error('deleteUser failed:', err);
    res.status(500).json({ error: 'Failed to delete user', message: err.message });
  }
});

export default router;