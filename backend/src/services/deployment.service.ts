import { deploymentQueue } from '../queues/deployment.queue';
import Project from '../models/Project';
import Deployment from '../models/Deployment';
import Log from '../models/Log';

export class DeploymentService {
  async triggerDeployment(
    projectId: string,
    commitHash: string,
    commitMessage: string,
    branch: string
  ): Promise<string> {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    const deployment = new Deployment({
      projectId,
      commitHash,
      commitMessage,
      branch,
      status: 'pending',
    });

    await deployment.save();

    await deploymentQueue.add('deploy', {
      deploymentId: deployment._id.toString(),
      projectId: project._id.toString(),
    });

    await project.updateOne({
      status: 'building',
      lastDeploymentId: deployment._id,
    });

    return deployment._id.toString();
  }

  async getDeployments(projectId: string, limit: number = 20): Promise<any[]> {
    const deployments = await Deployment.find({ projectId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return deployments;
  }

  async getDeployment(deploymentId: string): Promise<any> {
    const deployment = await Deployment.findById(deploymentId).lean();
    return deployment;
  }

  async getLogs(deploymentId: string): Promise<any[]> {
    const logs = await Log.find({ deploymentId })
      .sort({ timestamp: 1 })
      .lean();

    return logs;
  }

  async rollback(projectId: string, deploymentId: string): Promise<void> {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    const targetDeployment = await Deployment.findById(deploymentId);
    if (!targetDeployment) {
      throw new Error('Deployment not found');
    }

    if (targetDeployment.status !== 'success') {
      throw new Error('Can only rollback to successful deployments');
    }

    await this.triggerDeployment(
      projectId,
      targetDeployment.commitHash,
      `Rollback to ${targetDeployment.commitMessage}`,
      targetDeployment.branch
    );
  }
}

export const deploymentService = new DeploymentService();
