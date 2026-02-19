import express, { Response } from 'express';
import Project from '../models/Project';
import { authenticate, AuthRequest } from '../middleware/auth';
import { githubService } from '../services/github.service';
import { deploymentService } from '../services/deployment.service';

const router = express.Router();

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { name, repositoryUrl, repositoryId, branch, runtime } = req.body;

    if (!name || !repositoryUrl || !repositoryId || !runtime) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const user = await require('mongoose').model('User').findById(req.userId);

    const project = new Project({
      name,
      repositoryUrl,
      repositoryId,
      branch: branch || 'main',
      runtime,
      organizationId: user.organizationId,
      userId: req.userId,
      status: 'idle',
    });

    await project.save();

    res.status(201).json(project);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await require('mongoose').model('User').findById(req.userId);

    const projects = await Project.find({ organizationId: user.organizationId })
      .sort({ createdAt: -1 })
      .populate('lastDeploymentId')
      .lean();

    res.json(projects);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('lastDeploymentId')
      .lean();

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(project);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/deploy', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { commitHash, commitMessage, branch } = req.body;

    const deploymentId = await deploymentService.triggerDeployment(
      req.params.id,
      commitHash || 'latest',
      commitMessage || 'Manual deployment',
      branch || 'main'
    );

    res.json({ deploymentId });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id/deployments', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const deployments = await deploymentService.getDeployments(req.params.id);
    res.json(deployments);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id/rollback', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { deploymentId } = req.body;

    await deploymentService.rollback(req.params.id, deploymentId);

    res.json({ message: 'Rollback initiated' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
