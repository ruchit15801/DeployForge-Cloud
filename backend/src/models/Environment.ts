import mongoose, { Schema, Document } from 'mongoose';
import crypto from 'crypto';

export interface IEnvironment extends Document {
  projectId: mongoose.Types.ObjectId;
  key: string;
  value: string;
  encrypted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const algorithm = 'aes-256-cbc';
const secretKey = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');

const encrypt = (text: string): string => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, Buffer.from(secretKey, 'hex'), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
};

const decrypt = (text: string): string => {
  const parts = text.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encryptedText = parts[1];
  const decipher = crypto.createDecipheriv(algorithm, Buffer.from(secretKey, 'hex'), iv);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

const EnvironmentSchema = new Schema<IEnvironment>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    key: {
      type: String,
      required: true,
    },
    value: {
      type: String,
      required: true,
    },
    encrypted: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

EnvironmentSchema.pre('save', function (next) {
  if (this.isModified('value') && this.encrypted) {
    this.value = encrypt(this.value);
  }
  next();
});

EnvironmentSchema.methods.getDecryptedValue = function (): string {
  if (this.encrypted) {
    return decrypt(this.value);
  }
  return this.value;
};

export default mongoose.model<IEnvironment>('Environment', EnvironmentSchema);
