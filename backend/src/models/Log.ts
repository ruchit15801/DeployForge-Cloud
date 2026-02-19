import mongoose, { Schema, Document } from 'mongoose';

export interface ILog extends Document {
  deploymentId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

const LogSchema = new Schema<ILog>(
  {
    deploymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Deployment',
      required: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    level: {
      type: String,
      enum: ['info', 'warning', 'error', 'success'],
      default: 'info',
    },
    message: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

LogSchema.index({ deploymentId: 1, timestamp: -1 });
LogSchema.index({ projectId: 1, timestamp: -1 });

export default mongoose.model<ILog>('Log', LogSchema);
