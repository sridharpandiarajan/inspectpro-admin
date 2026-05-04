import { Router, Request, Response } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';
import {
  listAllProjects,
  listProjectsByUser,
  getProjectById,
  deleteProject,
} from '../services/project.service';

const router = Router();

router.use(requireAdmin);

/**
 * GET /api/projects — list all projects across all users
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const projects = await listAllProjects();
    res.json({ status: 'ok', projects, total: projects.length });
  } catch (err: any) {
    console.error('listAllProjects failed:', err);
    res.status(500).json({ error: 'Failed to list projects', message: err.message });
  }
});

/**
 * GET /api/projects/by-user/:userId — list one user's projects
 */
router.get('/by-user/:userId', async (req: Request<{ userId: string }>, res: Response) => {
  try {
    const { userId } = req.params;
    const projects = await listProjectsByUser(userId);
    res.json({ status: 'ok', projects, total: projects.length });
  } catch (err: any) {
    console.error('listProjectsByUser failed:', err);
    res.status(500).json({ error: 'Failed to list projects', message: err.message });
  }
});

/**
 * GET /api/projects/:userId/:projectId — get one project's details
 */
router.get('/:userId/:projectId', async (
  req: Request<{ userId: string; projectId: string }>,
  res: Response
) => {
  try {
    const { userId, projectId } = req.params;
    const project = await getProjectById(userId, projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ status: 'ok', project });
  } catch (err: any) {
    console.error('getProjectById failed:', err);
    res.status(500).json({ error: 'Failed to fetch project', message: err.message });
  }
});

/**
 * DELETE /api/projects/:userId/:projectId — delete project + cascade inspections
 */
router.delete('/:userId/:projectId', async (
  req: Request<{ userId: string; projectId: string }>,
  res: Response
) => {
  try {
    const { userId, projectId } = req.params;
    await deleteProject(userId, projectId);
    res.json({ status: 'ok', userId, projectId, deleted: true });
  } catch (err: any) {
    console.error('deleteProject failed:', err);
    res.status(500).json({ error: 'Failed to delete project', message: err.message });
  }
});

export default router;