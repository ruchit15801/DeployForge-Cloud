import { Job } from 'bull';
import { exec } from 'child_process';
import { promisify } from 'util';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import Project from '../models/Project';
import Deployment from '../models/Deployment';
import Log from '../models/Log';
import { awsService } from '../services/aws.service';
import simpleGit from 'simple-git';

const execAsync = promisify(exec);

export interface DeploymentJobData {
  deploymentId: string;
  projectId: string;
}

export async function buildAndDeploy(job: Job<DeploymentJobData>): Promise<void> {
  const { deploymentId, projectId } = job.data;

  const deployment = await Deployment.findById(deploymentId);
  const project = await Project.findById(projectId);

  if (!deployment || !project) {
    throw new Error('Deployment or project not found');
  }

  const tempDir = path.join(os.tmpdir(), `deployforge-${deploymentId}`);
  const git = simpleGit();

  try {
    await job.progress(10);
    await logMessage(deploymentId, projectId, 'info', 'Starting deployment process...');

    await fs.mkdir(tempDir, { recursive: true });

    await job.progress(20);
    await logMessage(deploymentId, projectId, 'info', 'Cloning repository...');

    await git.clone(project.repositoryUrl, tempDir, ['--branch', project.branch]);

    await job.progress(30);
    await logMessage(deploymentId, projectId, 'info', 'Installing dependencies...');

    if (project.runtime === 'node' || project.runtime === 'next') {
      await execAsync('npm install', { cwd: tempDir });
    } else if (project.runtime === 'python') {
      await execAsync('pip install -r requirements.txt', { cwd: tempDir });
    }

    await job.progress(40);
    await logMessage(deploymentId, projectId, 'info', 'Building application...');

    if (project.runtime === 'next') {
      await execAsync('npm run build', { cwd: tempDir });
    } else if (project.runtime === 'node') {
      await execAsync('npm run build || true', { cwd: tempDir });
    }

    await job.progress(50);
    await logMessage(deploymentId, projectId, 'info', 'Creating Docker image...');

    const dockerfileContent = generateDockerfile(project.runtime);
    await fs.writeFile(path.join(tempDir, 'Dockerfile'), dockerfileContent);

    const imageName = `deployforge-${projectId}`;
    const imageTag = `v${Date.now()}`;

    await execAsync(`docker build -t ${imageName}:${imageTag} .`, { cwd: tempDir });

    await job.progress(60);
    await logMessage(deploymentId, projectId, 'info', 'Pushing to ECR...');

    if (!project.ecrRepositoryName) {
      const repoName = `deployforge-${projectId}`;
      const repositoryUri = await awsService.createECRRepository(repoName);
      await project.updateOne({ ecrRepositoryName: repoName });
      project.ecrRepositoryName = repoName;
    }

    const repositoryUri = await awsService.createECRRepository(project.ecrRepositoryName);
    await awsService.pushImageToECR(`${imageName}:${imageTag}`, repositoryUri, imageTag);

    const fullImageUri = `${repositoryUri}:${imageTag}`;

    await deployment.updateOne({
      dockerImageUri: fullImageUri,
      status: 'deploying',
    });

    await job.progress(70);
    await logMessage(deploymentId, projectId, 'info', 'Deploying to EC2...');

    if (!project.ec2InstanceId) {
      const instanceId = await awsService.createEC2Instance();
      await project.updateOne({ ec2InstanceId: instanceId });

      await new Promise((resolve) => setTimeout(resolve, 30000));

      const publicIp = await awsService.getEC2InstancePublicIp(instanceId);
      const domain = `${project.name.toLowerCase().replace(/\s+/g, '-')}.deployforge.app`;
      await project.updateOne({ domain });

      await awsService.setupNginx(instanceId, domain, 3000);
      await awsService.setupSSL(instanceId, domain, 'admin@deployforge.app');
    }

    await awsService.deployToEC2(project.ec2InstanceId!, fullImageUri, 3000);

    await job.progress(90);
    await logMessage(deploymentId, projectId, 'success', 'Deployment completed successfully!');

    await deployment.updateOne({
      status: 'success',
      completedAt: new Date(),
    });

    await project.updateOne({
      status: 'running',
      dockerImageTag: imageTag,
    });

    await job.progress(100);
  } catch (error: any) {
    await logMessage(deploymentId, projectId, 'error', `Deployment failed: ${error.message}`);

    await deployment.updateOne({
      status: 'failed',
      error: error.message,
      completedAt: new Date(),
    });

    await project.updateOne({
      status: 'failed',
    });

    throw error;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

function generateDockerfile(runtime: string): string {
  if (runtime === 'next') {
    return `
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]
    `;
  } else if (runtime === 'node') {
    return `
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["node", "index.js"]
    `;
  } else {
    return `
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["python", "app.py"]
    `;
  }
}

async function logMessage(
  deploymentId: string,
  projectId: string,
  level: 'info' | 'warning' | 'error' | 'success',
  message: string
): Promise<void> {
  const log = new Log({
    deploymentId,
    projectId,
    level,
    message,
    timestamp: new Date(),
  });

  await log.save();

  const deployment = await Deployment.findById(deploymentId);
  if (deployment) {
    if (level === 'error') {
      deployment.buildLogs.push(`[ERROR] ${message}`);
    } else {
      deployment.buildLogs.push(`[${level.toUpperCase()}] ${message}`);
    }
    await deployment.save();
  }
}
