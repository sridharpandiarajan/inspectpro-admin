import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// GET /api/me — returns current admin's identity
// Used to verify the token round-trip works end-to-end
router.get('/', requireAdmin, (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    user: req.user,
  });
});

export default router;