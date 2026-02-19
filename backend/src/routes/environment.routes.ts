import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import Environment from '../models/Environment';
import Project from '../models/Project';

const router = express.Router();

router.get('/:projectId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const environments = await Environment.find({ projectId: req.params.projectId }).lean();

    const decryptedEnvironments = environments.map((env: any) => ({
      ...env,
      value: env.encrypted ? '***encrypted***' : env.value,
    }));

    res.json(decryptedEnvironments);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:projectId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { key, value } = req.body;

    if (!key || !value) {
      return res.status(400).json({ error: 'Key and value are required' });
    }

    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const existing = await Environment.findOne({
      projectId: req.params.projectId,
      key,
    });

    if (existing) {
      existing.value = value;
      existing.encrypted = true;
      await existing.save();
      return res.json(existing);
    }

    const environment = new Environment({
      projectId: req.params.projectId,
      key,
      value,
      encrypted: true,
    });

    await environment.save();

    res.status(201).json(environment);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:projectId/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { value } = req.body;

    const environment = await Environment.findOne({
      _id: req.params.id,
      projectId: req.params.projectId,
    });

    if (!environment) {
      return res.status(404).json({ error: 'Environment variable not found' });
    }

    environment.value = value;
    environment.encrypted = true;
    await environment.save();

    res.json(environment);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:projectId/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const environment = await Environment.findOneAndDelete({
      _id: req.params.id,
      projectId: req.params.projectId,
    });

    if (!environment) {
      return res.status(404).json({ error: 'Environment variable not found' });
    }

    res.json({ message: 'Environment variable deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
