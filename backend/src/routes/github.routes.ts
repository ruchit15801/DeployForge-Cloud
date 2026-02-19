import express, { Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { githubService } from '../services/github.service';
import User from '../models/User';

const router = express.Router();

router.get('/repositories', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);

    if (!user || !user.githubId) {
      return res.status(400).json({ error: 'GitHub account not connected' });
    }

    const accessToken = req.headers['x-github-token'] as string;

    if (!accessToken) {
      return res.status(400).json({ error: 'GitHub access token required' });
    }

    const repositories = await githubService.getRepositories(accessToken);
    res.json(repositories);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/repositories/:owner/:repo/branches', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { owner, repo } = req.params;
    const accessToken = req.headers['x-github-token'] as string;

    if (!accessToken) {
      return res.status(400).json({ error: 'GitHub access token required' });
    }

    const branches = await githubService.getBranches(accessToken, owner, repo);
    res.json(branches);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
