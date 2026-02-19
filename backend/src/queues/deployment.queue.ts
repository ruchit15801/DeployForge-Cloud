import Queue from 'bull';
import { buildAndDeploy } from '../jobs/deployment.job';

export const deploymentQueue = new Queue('deployment', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
});

deploymentQueue.process('deploy', async (job) => {
  await buildAndDeploy(job);
});

deploymentQueue.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

deploymentQueue.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed:`, err);
});
