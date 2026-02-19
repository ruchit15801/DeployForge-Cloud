# DeployForge Cloud - Quick Start Guide

## 🚀 5-Minute Setup

### Step 1: Install Dependencies

```bash
npm run install:all
```

### Step 2: Start Services with Docker Compose

```bash
docker-compose up -d
```

This starts MongoDB and Redis automatically.

### Step 3: Configure Environment Variables

**Backend** (`backend/.env`):
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/deployforge
REDIS_URL=redis://localhost:6379
JWT_SECRET=change-this-secret-key
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1
```

**Frontend** (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_GITHUB_CLIENT_ID=your-github-client-id
```

### Step 4: Run Development Servers

```bash
npm run dev
```

Or separately:
```bash
npm run dev:backend   # http://localhost:5000
npm run dev:frontend  # http://localhost:3000
```

### Step 5: Access the Application

1. Open http://localhost:3000
2. Register a new account or login
3. Connect your GitHub account
4. Create your first project!

## 📋 GitHub OAuth Setup

1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Set:
   - Application name: DeployForge Cloud
   - Homepage URL: http://localhost:3000
   - Authorization callback URL: http://localhost:3000/auth/github/callback
4. Copy Client ID and Client Secret to `.env` files

## 🐳 Docker Setup (Alternative)

If you prefer Docker:

```bash
docker-compose up
```

Backend will be available at http://localhost:5000
Frontend needs to be run separately: `cd frontend && npm run dev`

## ✅ Verify Installation

1. Check MongoDB: `mongosh` or MongoDB Compass
2. Check Redis: `redis-cli ping` (should return PONG)
3. Check Backend: http://localhost:5000/health
4. Check Frontend: http://localhost:3000

## 🎯 First Deployment

1. **Create Account**: Register at http://localhost:3000/register
2. **Connect GitHub**: Click "Connect GitHub" button
3. **Create Project**: 
   - Go to Projects page
   - Click "New Project"
   - Select repository
   - Choose runtime (Node.js/Next.js/Python)
4. **Deploy**: Click "Deploy" button on project page
5. **Monitor**: Watch logs in real-time!

## 🔧 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `docker-compose ps`
- Check connection string in `.env`

### Redis Connection Error
- Ensure Redis is running: `redis-cli ping`
- Check Redis URL in `.env`

### Docker Build Fails
- Ensure Docker is installed and running
- Check Docker socket permissions

### GitHub OAuth Not Working
- Verify callback URL matches exactly
- Check Client ID and Secret in both frontend and backend `.env`

### AWS Deployment Fails
- Verify AWS credentials are correct
- Check IAM permissions (EC2, ECR access)
- Ensure security group allows SSH, HTTP, HTTPS

## 📚 Next Steps

- Read full [README.md](./README.md) for detailed documentation
- Set up production deployment
- Configure custom domains
- Set up monitoring alerts

## 💡 Tips

- Use environment variables for all secrets
- Enable GitHub webhooks for auto-deployment
- Set up SSL certificates for production
- Monitor resource usage in AWS console

---

**Happy Deploying! 🚀**
