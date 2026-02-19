import mongoose, { Schema, Document } from 'mongoose';

export interface IDeployment extends Document {
  projectId: mongoose.Types.ObjectId;
  commitHash: string;
  commitMessage: string;
  branch: string;
  status: 'pending' | 'building' | 'deploying' | 'success' | 'failed';
  buildLogs: string[];
  deploymentLogs: string[];
  dockerImageUri?: string;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DeploymentSchema = new Schema<IDeployment>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    commitHash: {
      type: String,
      required: true,
    },
    commitMessage: {
      type: String,
      required: true,
    },
    branch: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'building', 'deploying', 'success', 'failed'],
      default: 'pending',
    },
    buildLogs: [
      {
        type: String,
      },
    ],
    deploymentLogs: [
      {
        type: String,
      },
    ],
    dockerImageUri: {
      type: String,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
    },
    error: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IDeployment>('Deployment', DeploymentSchema);
