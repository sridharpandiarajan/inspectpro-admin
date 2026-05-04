import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';
import { listAllReports, deleteReport } from '../services/report.service';

const router = Router();

router.use(requireAdmin);

/**
 * GET /api/reports — list all reports across all users
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const reports = await listAllReports();
    res.json({ status: 'ok', reports, total: reports.length });
  } catch (err: any) {
    console.error('listAllReports failed:', err);
    res.status(500).json({ error: 'Failed to list reports', message: err.message });
  }
});

/**
 * DELETE /api/reports/:userId/:reportId — delete a report's Firestore metadata
 */
router.delete('/:userId/:reportId', async (
  req: Request<{ userId: string; reportId: string }>,
  res: Response
) => {
  try {
    const { userId, reportId } = req.params;
    await deleteReport(userId, reportId);
    res.json({ status: 'ok', userId, reportId, deleted: true });
  } catch (err: any) {
    console.error('deleteReport failed:', err);
    res.status(500).json({ error: 'Failed to delete report', message: err.message });
  }
});

export default router;