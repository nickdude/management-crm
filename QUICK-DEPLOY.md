# Quick Start Deployment Commands

## 1️⃣ First Time Setup

### Install AWS EB CLI
```bash
brew install awsebcli
```

### Configure AWS
```bash
aws configure
# Enter your AWS Access Key ID and Secret Access Key
```

## 2️⃣ Backend Deployment

```bash
cd backend

# Initialize Elastic Beanstalk
eb init -p node.js-18 crm-backend --region us-east-1

# Create environment
eb create crm-backend-prod

# Set environment variables (update with your values)
eb setenv \
  NODE_ENV=production \
  DATABASE_URL="your-rds-url" \
  REDIS_HOST="your-redis-endpoint" \
  REDIS_PORT=6379 \
  JWT_SECRET="your-secret" \
  JWT_REFRESH_SECRET="your-refresh-secret" \
  FRONTEND_URL="your-amplify-url"

# Deploy
eb deploy

# Open in browser
eb open
```

## 3️⃣ Frontend Deployment

1. Push code to GitHub:
```bash
git add .
git commit -m "Deploy to AWS"
git push origin main
```

2. Go to AWS Amplify Console
3. Connect GitHub repository
4. Select `frontend` as root directory
5. Add environment variables:
   - `NEXT_PUBLIC_API_URL`
   - `NEXT_PUBLIC_SOCKET_URL`
6. Deploy!

## 4️⃣ Auto-Deploy Setup

### Backend Auto-Deploy
```bash
cd backend
eb deploy  # Manual deploy

# Or setup CodePipeline in AWS Console for auto-deploy on git push
```

### Frontend Auto-Deploy
✅ Already enabled! Every git push to main → auto deploys

## 🎯 Daily Workflow

```bash
# Make your changes
git add .
git commit -m "Your changes"
git push origin main

# Frontend auto-deploys ✨
# Backend: run `eb deploy` or setup CodePipeline
```

## 📋 Environment Variables Checklist

### Backend (Elastic Beanstalk)
- [ ] NODE_ENV=production
- [ ] DATABASE_URL (RDS PostgreSQL)
- [ ] REDIS_HOST (ElastiCache)
- [ ] JWT_SECRET
- [ ] JWT_REFRESH_SECRET
- [ ] SMTP credentials
- [ ] FRONTEND_URL
- [ ] ALLOWED_ORIGINS

### Frontend (Amplify)
- [ ] NEXT_PUBLIC_API_URL
- [ ] NEXT_PUBLIC_SOCKET_URL

## 🚀 Done!
