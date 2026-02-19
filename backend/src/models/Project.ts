import mongoose, { Schema, Document } from 'mongoose';

export interface IProject extends Document {
  name: string;
  repositoryUrl: string;
  repositoryId: string;
  branch: string;
  runtime: 'node' | 'next' | 'python';
  organizationId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  status: 'idle' | 'building' | 'deploying' | 'running' | 'failed';
  domain?: string;
  customDomain?: string;
  ec2InstanceId?: string;
  ecrRepositoryName?: string;
  dockerImageTag?: string;
  lastDeploymentId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    name: {
      type: String,
      required: true,
    },
    repositoryUrl: {
      type: String,
      required: true,
    },
    repositoryId: {
      type: String,
      required: true,
    },
    branch: {
      type: String,
      default: 'main',
    },
    runtime: {
      type: String,
      enum: ['node', 'next', 'python'],
      required: true,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['idle', 'building', 'deploying', 'running', 'failed'],
      default: 'idle',
    },
    domain: {
      type: String,
    },
    customDomain: {
      type: String,
    },
    ec2InstanceId: {
      type: String,
    },
    ecrRepositoryName: {
      type: String,
    },
    dockerImageTag: {
      type: String,
    },
    lastDeploymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Deployment',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IProject>('Project', ProjectSchema);
