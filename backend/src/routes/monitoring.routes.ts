import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import Project from '../models/Project';
import Deployment from '../models/Deployment';
import Log from '../models/Log';

const router = express.Router();

router.get('/:projectId/stats', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const totalDeployments = await Deployment.countDocuments({ projectId: req.params.projectId });
    const successfulDeployments = await Deployment.countDocuments({
      projectId: req.params.projectId,
      status: 'success',
    });
    const failedDeployments = await Deployment.countDocuments({
      projectId: req.params.projectId,
      status: 'failed',
    });

    const recentDeployments = await Deployment.find({ projectId: req.params.projectId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const uptime = project.status === 'running' ? 99.9 : 0;

    const cpuUsage = Math.random() * 30 + 20;
    const memoryUsage = Math.random() * 40 + 30;

    res.json({
      totalDeployments,
      successfulDeployments,
      failedDeployments,
      successRate: totalDeployments > 0 ? (successfulDeployments / totalDeployments) * 100 : 0,
      uptime,
      cpuUsage: parseFloat(cpuUsage.toFixed(2)),
      memoryUsage: parseFloat(memoryUsage.toFixed(2)),
      recentDeployments,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:projectId/logs', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 100 } = req.query;

    const logs = await Log.find({ projectId: req.params.projectId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit as string))
      .lean();

    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
