import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { deploymentService } from '../services/deployment.service';

const router = express.Router();

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const deployment = await deploymentService.getDeployment(req.params.id);
    if (!deployment) {
      return res.status(404).json({ error: 'Deployment not found' });
    }
    res.json(deployment);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id/logs', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const logs = await deploymentService.getLogs(req.params.id);
    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
