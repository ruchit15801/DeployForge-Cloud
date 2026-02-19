# DeployForge Cloud

**DevOps Automation & CI/CD SaaS Platform**

A complete, production-ready SaaS platform for automated deployments with GitHub integration, Docker containerization, and AWS cloud deployment.

## 🎯 Overview

DeployForge Cloud is a comprehensive DevOps automation platform that enables developers to:

- Connect GitHub repositories
- Automatically build and deploy applications
- Dockerize applications
- Deploy to AWS EC2 with auto-scaling
- Monitor deployments in real-time
- Manage environment variables securely
- Set up custom domains with SSL

## 🏗 Architecture

### Tech Stack

**Frontend:**
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- React Query (TanStack Query)
- Zustand (State Management)
- Recharts (Data Visualization)
- Lucide React (Icons)

**Backend:**
- Node.js with Express
- TypeScript
- MongoDB (Mongoose)
- Redis
- Bull Queue (Job Processing)
- Docker
- AWS SDK (EC2, ECR)
- GitHub API Integration

**Infrastructure:**
- AWS EC2 (Compute)
- AWS ECR (Container Registry)
- Docker (Containerization)
- Nginx (Reverse Proxy)
- Let's Encrypt (SSL Certificates)
- PM2 (Process Management)

## 📁 Project Structure

```
DeployForge-Cloud/
├── frontend/                 # Next.js frontend application
│   ├── app/                 # App router pages
│   │   ├── dashboard/       # Dashboard page
│   │   ├── projects/        # Projects pages
│   │   ├── deployments/     # Deployment logs
│   │   ├── monitoring/      # Monitoring dashboard
│   │   ├── settings/        # Settings page
│   │   ├── login/           # Login page
│   │   └── register/        # Registration page
│   ├── components/          # React components
│   ├── lib/                 # Utilities and API client
│   └── middleware.ts        # Next.js middleware
│
├── backend/                  # Express backend API
│   ├── src/
│   │   ├── config/          # Database and Redis config
│   │   ├── models/          # MongoDB models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic services
│   │   ├── jobs/            # Background jobs
│   │   ├── queues/          # Bull queue setup
│   │   └── middleware/      # Express middleware
│   └── server.ts            # Entry point
│
└── README.md                # This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- MongoDB (local or Atlas)
- Redis
- Docker
- AWS Account with EC2 and ECR access
- GitHub OAuth App

### Installation

1. **Clone the repository**

```bash
git clone <repository-url>
cd DeployForge-Cloud
```

2. **Install dependencies**

```bash
npm run install:all
```

Or install separately:

```bash
cd frontend && npm install
cd ../backend && npm install
```

3. **Set up environment variables**

Create `.env` files in both frontend and backend directories:

**Backend `.env`:**

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/deployforge
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key-change-this
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_WEBHOOK_SECRET=your-github-webhook-secret
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_AMI_ID=ami-0c55b159cbfafe1f0
AWS_SECURITY_GROUP_ID=your-security-group-id
ENCRYPTION_KEY=your-32-byte-encryption-key
```

**Frontend `.env.local`:**

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_GITHUB_CLIENT_ID=your-github-client-id
```

4. **Start MongoDB and Redis**

```bash
# MongoDB (if running locally)
mongod

# Redis (if running locally)
redis-server
```

5. **Run the development servers**

```bash
# From root directory
npm run dev

# Or run separately:
npm run dev:backend    # Backend on http://localhost:5000
npm run dev:frontend   # Frontend on http://localhost:3000
```

## 📚 API Documentation

### Authentication

**POST** `/api/auth/register`
- Register a new user
- Body: `{ email, password, name }`
- Returns: `{ token, user }`

**POST** `/api/auth/login`
- Login with email/password
- Body: `{ email, password }`
- Returns: `{ token, user }`

**GET** `/api/auth/github?code={code}`
- GitHub OAuth callback
- Returns: `{ token, user }`

**GET** `/api/auth/me`
- Get current user (requires auth)
- Returns: `{ user }`

### Projects

**GET** `/api/projects`
- Get all projects for user's organization
- Returns: `[Project]`

**POST** `/api/projects`
- Create a new project
- Body: `{ name, repositoryUrl, repositoryId, branch, runtime }`
- Returns: `Project`

**GET** `/api/projects/:id`
- Get project details
- Returns: `Project`

**POST** `/api/projects/:id/deploy`
- Trigger deployment
- Body: `{ commitHash, commitMessage, branch }`
- Returns: `{ deploymentId }`

**GET** `/api/projects/:id/deployments`
- Get project deployments
- Returns: `[Deployment]`

**PUT** `/api/projects/:id/rollback`
- Rollback to previous deployment
- Body: `{ deploymentId }`
- Returns: `{ message }`

### Deployments

**GET** `/api/deployments/:id`
- Get deployment details
- Returns: `Deployment`

**GET** `/api/deployments/:id/logs`
- Get deployment logs
- Returns: `[Log]`

### GitHub Integration

**GET** `/api/github/repositories`
- Get user's GitHub repositories
- Headers: `x-github-token: {token}`
- Returns: `[Repository]`

**GET** `/api/github/repositories/:owner/:repo/branches`
- Get repository branches
- Headers: `x-github-token: {token}`
- Returns: `[Branch]`

### Webhooks

**POST** `/api/webhook/github`
- GitHub webhook endpoint
- Headers: `x-hub-signature-256: {signature}`
- Body: GitHub webhook payload
- Automatically triggers deployment on push

### Environment Variables

**GET** `/api/env/:projectId`
- Get environment variables
- Returns: `[Environment]` (values encrypted)

**POST** `/api/env/:projectId`
- Create environment variable
- Body: `{ key, value }`
- Returns: `Environment`

**PUT** `/api/env/:projectId/:id`
- Update environment variable
- Body: `{ value }`
- Returns: `Environment`

**DELETE** `/api/env/:projectId/:id`
- Delete environment variable
- Returns: `{ message }`

### Monitoring

**GET** `/api/monitoring/:projectId/stats`
- Get project statistics
- Returns: `{ totalDeployments, successfulDeployments, failedDeployments, successRate, uptime, cpuUsage, memoryUsage, recentDeployments }`

**GET** `/api/monitoring/:projectId/logs`
- Get project logs
- Query: `?limit=100`
- Returns: `[Log]`

## 🔄 Deployment Flow

1. **User connects GitHub repository**
   - Selects repository and branch
   - Chooses runtime (Node.js, Next.js, Python)
   - Sets up project

2. **GitHub webhook triggers on push**
   - Webhook received at `/api/webhook/github`
   - Validates signature
   - Creates deployment record

3. **Build process (Bull Queue)**
   - Clones repository
   - Installs dependencies
   - Builds application
   - Creates Docker image

4. **Docker & AWS deployment**
   - Pushes image to ECR
   - Creates/updates EC2 instance
   - Deploys container
   - Configures Nginx
   - Sets up SSL certificate

5. **Monitoring & logs**
   - Real-time log streaming
   - Status updates
   - Error tracking

## 🗄 Database Schema

### Users
- `email` (unique)
- `password` (hashed)
- `githubId`, `githubUsername`
- `name`, `avatar`
- `role` (user/admin)
- `organizationId`

### Organizations
- `name`, `slug` (unique)
- `ownerId`
- `members[]`
- `plan` (free/pro/enterprise)

### Projects
- `name`
- `repositoryUrl`, `repositoryId`, `branch`
- `runtime` (node/next/python)
- `status` (idle/building/deploying/running/failed)
- `domain`, `customDomain`
- `ec2InstanceId`, `ecrRepositoryName`
- `dockerImageTag`
- `organizationId`, `userId`

### Deployments
- `projectId`
- `commitHash`, `commitMessage`, `branch`
- `status` (pending/building/deploying/success/failed)
- `buildLogs[]`, `deploymentLogs[]`
- `dockerImageUri`
- `startedAt`, `completedAt`
- `error`

### Environments
- `projectId`
- `key`, `value` (encrypted)
- `encrypted` (boolean)

### Logs
- `deploymentId`, `projectId`
- `level` (info/warning/error/success)
- `message`
- `timestamp`
- `metadata`

### Subscriptions
- `organizationId`
- `plan` (free/pro/enterprise)
- `status` (active/cancelled/expired)
- `currentPeriodStart`, `currentPeriodEnd`
- `stripeSubscriptionId`

## 🔐 Security Features

- JWT authentication
- Password hashing (bcrypt)
- Environment variable encryption (AES-256-CBC)
- GitHub webhook signature validation
- Rate limiting
- Helmet.js security headers
- CORS configuration

## 🎨 UI Features

- **Modern Design**: Clean, professional interface with Tailwind CSS
- **Responsive**: Works on all device sizes
- **Real-time Updates**: Live deployment status and logs
- **Dark Mode Ready**: Easy to extend with dark theme
- **Interactive Charts**: CPU, memory, and deployment metrics
- **Status Indicators**: Color-coded deployment statuses
- **Error Highlighting**: Clear error messages and logs

## 🚀 Production Deployment

### Backend Deployment

1. **Build the backend**

```bash
cd backend
npm run build
```

2. **Set up PM2**

```bash
npm install -g pm2
pm2 start dist/server.js --name deployforge-backend
pm2 save
pm2 startup
```

3. **Configure Nginx**

```nginx
server {
    listen 80;
    server_name api.deployforge.app;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Frontend Deployment

1. **Build the frontend**

```bash
cd frontend
npm run build
```

2. **Deploy to Vercel/Netlify**

```bash
vercel --prod
```

Or use Docker:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔧 Configuration

### AWS Setup

1. Create IAM user with EC2 and ECR permissions
2. Create security group with SSH (22), HTTP (80), HTTPS (443) access
3. Get AMI ID for your region
4. Configure AWS credentials in `.env`

### GitHub OAuth Setup

1. Go to GitHub Settings > Developer settings > OAuth Apps
2. Create new OAuth App
3. Set Authorization callback URL: `http://localhost:3000/auth/github/callback`
4. Copy Client ID and Client Secret to `.env`

### GitHub Webhook Setup

1. Go to repository Settings > Webhooks
2. Add webhook URL: `https://your-api-domain.com/api/webhook/github`
3. Set content type: `application/json`
4. Select events: `push`
5. Generate secret and add to `GITHUB_WEBHOOK_SECRET`

## 📊 Monitoring & Logging

- **Winston**: Backend logging
- **React Query**: Frontend data fetching with caching
- **Real-time Logs**: WebSocket-like polling for deployment logs
- **Metrics**: CPU, memory, uptime tracking
- **Error Tracking**: Comprehensive error logging

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
- Open an issue on GitHub
- Check documentation
- Contact support@deployforge.app

## 🎯 Roadmap

- [ ] Blue-Green deployment support
- [ ] Multi-region deployment
- [ ] Auto-scaling groups
- [ ] CI/CD status badges
- [ ] Audit logs
- [ ] Team collaboration features
- [ ] Advanced monitoring dashboards
- [ ] Cost optimization features

## 🙏 Acknowledgments

Built with:
- Next.js
- Express
- MongoDB
- Redis
- Bull Queue
- Docker
- AWS Services
- GitHub API

---

**DeployForge Cloud** - Making DevOps Simple 🚀
