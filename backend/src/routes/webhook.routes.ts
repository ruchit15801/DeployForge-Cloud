import express, { Request, Response } from 'express';
import crypto from 'crypto';
import Project from '../models/Project';
import { deploymentService } from '../services/deployment.service';

const router = express.Router();

router.post('/github', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-hub-signature-256'] as string;
    const payload = JSON.stringify(req.body);

    if (signature) {
      const secret = process.env.GITHUB_WEBHOOK_SECRET || '';
      const hmac = crypto.createHmac('sha256', secret);
      const digest = 'sha256=' + hmac.update(payload).digest('hex');

      if (signature !== digest) {
        return res.status(401).json({ error: 'Invalid signature' });
      }
    }

    const { repository, ref, commits, head_commit } = req.body;

    if (!repository || !ref || !head_commit) {
      return res.status(400).json({ error: 'Invalid webhook payload' });
    }

    const branch = ref.replace('refs/heads/', '');
    const repositoryId = repository.id.toString();

    const project = await Project.findOne({
      repositoryId,
      branch,
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await deploymentService.triggerDeployment(
      project._id.toString(),
      head_commit.id,
      head_commit.message,
      branch
    );

    res.json({ message: 'Webhook processed successfully' });
  } catch (error: any) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
