# 🚀 AWS Deployment Guide - CRM Application

## Complete Step-by-Step Deployment with Auto-Deploy from Git

---

## 📋 Prerequisites

- AWS Account (created ✓)
- GitHub repository with your code
- AWS CLI installed (optional but recommended)

---

## Part 1: Create AWS RDS PostgreSQL Database (15 mins)

### Step 1: Create RDS Instance

1. Go to **AWS Console** → Search **"RDS"**
2. Click **"Create database"**
3. Choose settings:
   - **Engine**: PostgreSQL (version 15 or 16)
   - **Template**: Free tier (or Production for production)
   - **DB instance identifier**: `crm-database`
   - **Master username**: `crmadmin`
   - **Master password**: Create strong password (save it!)
   - **DB instance class**: db.t3.micro (free tier) or db.t3.small
   - **Storage**: 20 GB (auto-scaling enabled)
   - **Connectivity**: 
     - **Public access**: Yes (for now)
     - **VPC security group**: Create new → Name it `crm-db-sg`
4. Click **"Create database"**
5. **Wait 5-10 minutes** for database to be available

### Step 2: Configure Security Group

1. Go to **EC2** → **Security Groups**
2. Find `crm-db-sg`
3. Click **"Edit inbound rules"**
4. Add rule:
   - **Type**: PostgreSQL
   - **Port**: 5432
   - **Source**: Anywhere (0.0.0.0/0) - for testing only!
   - (Later change to specific IPs for security)
5. Save rules

### Step 3: Get Database Connection String

1. Go back to **RDS** → **Databases** → Click `crm-database`
2. Copy **"Endpoint"** (looks like: `crm-database.abc123.us-east-1.rds.amazonaws.com`)
3. Your DATABASE_URL will be:
   ```
   postgresql://crmadmin:YOUR_PASSWORD@crm-database.abc123.us-east-1.rds.amazonaws.com:5432/postgres?schema=public
   ```

---

## Part 2: Create AWS ElastiCache Redis (10 mins)

### Step 1: Create Redis Cluster

1. Go to **AWS Console** → Search **"ElastiCache"**
2. Click **"Get started"** → **"Create cluster"**
3. Choose settings:
   - **Cluster engine**: Redis
   - **Cluster mode**: Disabled (easier setup)
   - **Name**: `crm-redis`
   - **Node type**: cache.t3.micro (free tier eligible)
   - **Number of replicas**: 0 (for testing)
   - **Subnet group**: Create new or use default
4. **Network settings**:
   - **VPC**: Same as RDS
   - **Security group**: Create new → Name `crm-redis-sg`
5. Click **"Create"**
6. Wait 5-10 minutes

### Step 2: Configure Redis Security Group

1. Go to **EC2** → **Security Groups**
2. Find `crm-redis-sg`
3. **Edit inbound rules**:
   - **Type**: Custom TCP
   - **Port**: 6379
   - **Source**: Anywhere (0.0.0.0/0) - for testing
4. Save rules

### Step 3: Get Redis Endpoint

1. Go to **ElastiCache** → **Redis clusters** → Click `crm-redis`
2. Copy **"Primary endpoint"** (without :6379)
3. Your REDIS_HOST: `crm-redis.abc123.cache.amazonaws.com`

---

## Part 3: Deploy Backend to Elastic Beanstalk (20 mins)

### Step 1: Install EB CLI (one-time setup)

```bash
# On macOS
brew install awsebcli

# Or with pip
pip install awsebcli --upgrade
```

### Step 2: Configure AWS Credentials

```bash
# In terminal
aws configure

# Enter:
# AWS Access Key ID: (from AWS Console → IAM → Users → Security credentials)
# AWS Secret Access Key: (from IAM)
# Default region: us-east-1 (or your preferred region)
# Default output format: json
```

### Step 3: Initialize Elastic Beanstalk

```bash
# Navigate to backend folder
cd /Users/manishsharma/Desktop/crm/backend

# Initialize EB
eb init

# Answer prompts:
# - Select region: us-east-1 (or your choice)
# - Application name: crm-backend
# - Platform: Node.js
# - Platform version: Node.js 18 running on 64bit Amazon Linux 2023
# - Do you want to set up SSH: No (for now)
```

### Step 4: Create Environment

```bash
# Create production environment
eb create crm-backend-prod

# This will:
# - Create load balancer
# - Create EC2 instances
# - Deploy your code
# - Take 5-10 minutes

# Check status
eb status
```

### Step 5: Set Environment Variables

```bash
# Set all environment variables
eb setenv \
  NODE_ENV=production \
  PORT=8080 \
  DATABASE_URL="postgresql://crmadmin:YOUR_PASSWORD@YOUR_RDS_ENDPOINT:5432/postgres?schema=public" \
  REDIS_HOST="YOUR_REDIS_ENDPOINT" \
  REDIS_PORT=6379 \
  JWT_SECRET="your-super-secret-key-change-this" \
  JWT_REFRESH_SECRET="your-refresh-secret-change-this" \
  JWT_EXPIRE=1d \
  JWT_REFRESH_EXPIRE=7d \
  SMTP_HOST="smtp.gmail.com" \
  SMTP_PORT=587 \
  SMTP_USER="your-email@gmail.com" \
  SMTP_PASS="your-app-password" \
  FRONTEND_URL="http://localhost:3000" \
  ALLOWED_ORIGINS="http://localhost:3000"

# This will restart the environment
```

### Step 6: Get Backend URL

```bash
# Get your application URL
eb open

# Or check status
eb status

# Your backend URL will be something like:
# http://crm-backend-prod.us-east-1.elasticbeanstalk.com
```

### Step 7: Run Database Migrations

```bash
# SSH into instance (enable SSH first if needed)
eb ssh

# Or run migrations locally pointing to RDS
cd /Users/manishsharma/Desktop/crm/backend
DATABASE_URL="your-rds-url" npx prisma migrate deploy
DATABASE_URL="your-rds-url" npm run seed
```

---

## Part 4: Deploy Frontend to AWS Amplify (15 mins)

### Step 1: Push Code to GitHub

```bash
# If not already done, initialize git
cd /Users/manishsharma/Desktop/crm
git init
git add .
git commit -m "Initial commit for AWS deployment"

# Create GitHub repo and push
git remote add origin https://github.com/YOUR_USERNAME/crm-app.git
git branch -M main
git push -u origin main
```

### Step 2: Connect to AWS Amplify

1. Go to **AWS Console** → Search **"AWS Amplify"**
2. Click **"Get started"** (under Host your web app)
3. Choose **GitHub** → Click **"Continue"**
4. **Authorize AWS Amplify** to access GitHub
5. Select your repository: `crm-app`
6. Select branch: `main`
7. Click **"Next"**

### Step 3: Configure Build Settings

1. **App name**: `crm-frontend`
2. **Branch**: main
3. Amplify will auto-detect `amplify.yml` ✓
4. **Monorepo settings**:
   - Root directory: `frontend`
5. Click **"Advanced settings"**
6. **Add environment variables**:
   - `NEXT_PUBLIC_API_URL`: `http://YOUR-BACKEND.elasticbeanstalk.com/api/v1`
   - `NEXT_PUBLIC_SOCKET_URL`: `http://YOUR-BACKEND.elasticbeanstalk.com`
7. Click **"Next"** → **"Save and deploy"**

### Step 4: Wait for Build

- Build will take 5-10 minutes
- You'll see stages: Provision → Build → Deploy → Verify
- Once done, you'll get a URL like: `https://main.d1a2b3c4d5e6f7.amplifyapp.com`

---

## Part 5: Enable Auto-Deploy from Git ✨

### For Backend (Elastic Beanstalk)

#### Option A: Using EB CLI with Git (Recommended)

```bash
cd /Users/manishsharma/Desktop/crm/backend

# Link EB to git
eb use crm-backend-prod

# From now on, deploy with:
git add .
git commit -m "Your changes"
eb deploy
```

#### Option B: CodePipeline (Full CI/CD)

1. Go to **AWS CodePipeline** → **Create pipeline**
2. **Pipeline name**: `crm-backend-pipeline`
3. **Source**:
   - Provider: GitHub (Version 2)
   - Connect to GitHub
   - Repository: `YOUR_USERNAME/crm-app`
   - Branch: `main`
   - Path filter: `backend/**`
4. **Build stage**: Skip (or add CodeBuild for tests)
5. **Deploy stage**:
   - Provider: AWS Elastic Beanstalk
   - Application: `crm-backend`
   - Environment: `crm-backend-prod`
6. Click **"Create pipeline"**

**Now every push to GitHub → Auto deploys backend!**

### For Frontend (Amplify)

✅ **Already auto-deploys!** Every push to `main` branch automatically:
- Builds frontend
- Deploys to Amplify
- No extra setup needed

---

## Part 6: Update CORS and Environment Variables

### Update Backend Environment Variables

```bash
cd backend
eb setenv \
  FRONTEND_URL="https://YOUR-AMPLIFY-URL.amplifyapp.com" \
  ALLOWED_ORIGINS="https://YOUR-AMPLIFY-URL.amplifyapp.com"
```

### Update Frontend Environment Variables

1. Go to **AWS Amplify** → Your app → **Environment variables**
2. Update:
   - `NEXT_PUBLIC_API_URL`: `http://YOUR-BACKEND.elasticbeanstalk.com/api/v1`
   - `NEXT_PUBLIC_SOCKET_URL`: `http://YOUR-BACKEND.elasticbeanstalk.com`
3. **Redeploy** frontend

---

## Part 7: Configure Custom Domain (Optional)

### For Backend:

1. Go to **Elastic Beanstalk** → Your environment → **Configuration**
2. **Load balancer** → Edit
3. Add **SSL certificate** from AWS Certificate Manager
4. Route53: Create A record → Point to Load Balancer

### For Frontend:

1. Go to **AWS Amplify** → **Domain management**
2. Click **"Add domain"**
3. Enter your domain (e.g., `mycrm.com`)
4. Follow DNS setup instructions
5. Amplify auto-configures SSL ✓

---

## 🎯 Final Checklist

- [ ] RDS PostgreSQL created and accessible
- [ ] ElastiCache Redis created and accessible
- [ ] Backend deployed to Elastic Beanstalk
- [ ] Database migrations run successfully
- [ ] Frontend deployed to AWS Amplify
- [ ] Environment variables configured correctly
- [ ] CORS settings updated
- [ ] Auto-deploy working (push to Git → auto builds)
- [ ] Test: Can login and use app?

---

## 🚨 Troubleshooting

### Backend won't start:

```bash
# Check logs
eb logs

# Common issues:
# - DATABASE_URL incorrect
# - Prisma migrations not run
# - Redis connection failed
```

### Frontend build fails:

1. Go to **Amplify** → **Build details**
2. Check build logs
3. Common issues:
   - Missing environment variables
   - API URL incorrect
   - Build command failed

### Database connection errors:

```bash
# Test connection from local machine
psql "postgresql://crmadmin:PASSWORD@YOUR-RDS-ENDPOINT:5432/postgres"

# If fails, check:
# - Security group allows your IP
# - RDS is publicly accessible
# - Credentials correct
```

---

## 📊 Costs Estimate (AWS Free Tier)

- **RDS db.t3.micro**: Free for 12 months (750 hours/month)
- **ElastiCache t3.micro**: ~$12/month (no free tier)
- **Elastic Beanstalk**: Free (you only pay for EC2)
- **EC2 t2.micro**: Free for 12 months (750 hours/month)
- **AWS Amplify**: 1000 build minutes free/month
- **Data transfer**: 15 GB free/month

**Total**: ~$15-25/month after free tier limits

---

## 🔄 Daily Workflow

```bash
# Make changes to your code
cd /Users/manishsharma/Desktop/crm

# Commit and push
git add .
git commit -m "Added new feature"
git push origin main

# ✨ That's it! 
# - Frontend auto-deploys in 5 mins
# - Backend auto-deploys if CodePipeline setup (or run: eb deploy)
```

---

## 🎉 You're Live!

Your URLs:
- **Frontend**: https://YOUR-APP-ID.amplifyapp.com
- **Backend**: http://YOUR-APP.elasticbeanstalk.com
- **API**: http://YOUR-APP.elasticbeanstalk.com/api/v1

---

## Need Help?

- AWS Support: https://console.aws.amazon.com/support
- EB CLI Docs: https://docs.aws.amazon.com/elasticbeanstalk/
- Amplify Docs: https://docs.amplify.aws/
