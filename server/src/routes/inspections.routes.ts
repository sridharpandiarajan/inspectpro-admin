import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';
import {
  listAllInspections,
  deleteInspection,
  type ListInspectionsFilters,
} from '../services/inspection.service';

const router = Router();

router.use(requireAdmin);

/**
 * GET /api/inspections — list inspections with optional filters
 * Query params: ownerId, projectId, level, object, startDate, endDate, limit
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const filters: ListInspectionsFilters = {
      ownerId: typeof req.query.ownerId === 'string' ? req.query.ownerId : undefined,
      projectId: typeof req.query.projectId === 'string' ? req.query.projectId : undefined,
      level: typeof req.query.level === 'string' ? req.query.level : undefined,
      object: typeof req.query.object === 'string' ? req.query.object : undefined,
      startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
      endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
      limit: typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : undefined,
    };

    const inspections = await listAllInspections(filters);
    res.json({ status: 'ok', inspections, total: inspections.length, filters });
  } catch (err: any) {
    console.error('listAllInspections failed:', err);
    res.status(500).json({ error: 'Failed to list inspections', message: err.message });
  }
});

/**
 * DELETE /api/inspections/:userId/:projectId/:inspectionId — delete one inspection
 */
router.delete('/:userId/:projectId/:inspectionId', async (
  req: Request<{ userId: string; projectId: string; inspectionId: string }>,
  res: Response
) => {
  try {
    const { userId, projectId, inspectionId } = req.params;
    await deleteInspection(userId, projectId, inspectionId);
    res.json({ status: 'ok', userId, projectId, inspectionId, deleted: true });
  } catch (err: any) {
    console.error('deleteInspection failed:', err);
    res.status(500).json({ error: 'Failed to delete inspection', message: err.message });
  }
});

export default router;