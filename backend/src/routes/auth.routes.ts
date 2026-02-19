import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Organization from '../models/Organization';
import { githubService } from '../services/github.service';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      email,
      password: hashedPassword,
      name,
    });

    await user.save();

    const organization = new Organization({
      name: `${name}'s Organization`,
      slug: `${name.toLowerCase().replace(/\s+/g, '-')}-org`,
      ownerId: user._id,
      members: [user._id],
    });

    await organization.save();

    await user.updateOne({ organizationId: organization._id });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'your-secret-key', {
      expiresIn: '7d',
    });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        organizationId: organization._id,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'your-secret-key', {
      expiresIn: '7d',
    });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        organizationId: user.organizationId,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/github', async (req: Request, res: Response) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code is required' });
    }

    const clientId = process.env.GITHUB_CLIENT_ID || '';
    const clientSecret = process.env.GITHUB_CLIENT_SECRET || '';

    const accessToken = await githubService.getAccessToken(
      code as string,
      clientId,
      clientSecret
    );

    const githubUser = await githubService.getUser(accessToken);

    let user = await User.findOne({ githubId: githubUser.id.toString() });

    if (!user) {
      user = await User.findOne({ email: githubUser.email });

      if (user) {
        await user.updateOne({
          githubId: githubUser.id.toString(),
          githubUsername: githubUser.login,
          avatar: githubUser.avatar_url,
        });
      } else {
        user = new User({
          email: githubUser.email || `${githubUser.login}@github.com`,
          githubId: githubUser.id.toString(),
          githubUsername: githubUser.login,
          name: githubUser.name || githubUser.login,
          avatar: githubUser.avatar_url,
        });

        await user.save();

        const organization = new Organization({
          name: `${user.name}'s Organization`,
          slug: `${user.name.toLowerCase().replace(/\s+/g, '-')}-org`,
          ownerId: user._id,
          members: [user._id],
        });

        await organization.save();

        await user.updateOne({ organizationId: organization._id });
      }
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'your-secret-key', {
      expiresIn: '7d',
    });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        organizationId: user.organizationId,
        githubUsername: user.githubUsername,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).populate('organizationId');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      organizationId: user.organizationId,
      githubUsername: user.githubUsername,
      avatar: user.avatar,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
