import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';
import { getAnalytics } from '../services/analytics.service';

const router = Router();

router.use(requireAdmin);

/**
 * GET /api/analytics — dashboard summary stats
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const data = await getAnalytics();
    res.json({ status: 'ok', data });
  } catch (err: any) {
    console.error('getAnalytics failed:', err);
    res.status(500).json({ error: 'Failed to fetch analytics', message: err.message });
  }
});

export default router;