# CRM Application - Docker Deployment Complete Setup

Complete Docker and deployment configuration for deploying the CRM application on AWS EC2 with PostgreSQL, Redis, and Nginx.

## 📦 What's Included

### Docker Configuration Files
- ✅ **Backend Dockerfile** - Multi-stage Node.js build
- ✅ **Frontend Dockerfile** - Optimized Next.js build
- ✅ **docker-compose.yml** - Orchestrates all services
- ✅ **nginx.conf** - Reverse proxy configuration
- ✅ **.dockerignore** - Excludes unnecessary files

### Deployment Scripts
- ✅ **deploy.sh** - Automated deployment script (interactive menu + CLI options)
- ✅ **generate-secrets.sh** - Generate secure passwords and secrets

### Environment Configuration
- ✅ **.env.backend.example** - Backend environment template
- ✅ **.env.frontend.example** - Frontend environment template
- ✅ **.gitignore** - Updated to exclude secrets and builds

### Documentation
- ✅ **EC2-DOCKER-DEPLOYMENT.md** - Complete 11-step deployment guide
- ✅ **DOCKER-QUICK-START.md** - Quick reference for common tasks
- ✅ **PRE-DEPLOYMENT-CHECKLIST.md** - Verification checklist
- ✅ **DEPLOYMENT-FLOWCHART.md** - Visual step-by-step guide
- ✅ **DEPLOYMENT-SETUP-SUMMARY.md** - Architecture and file overview

## 🚀 Quick Start

### 1️⃣ Local Development (5 minutes)

```bash
# Copy environment file
cp .env.backend.example .env

# Start all services
docker-compose up -d

# Setup database
docker-compose exec backend npm run seed

# Access application
# Frontend: http://localhost:3000
# Backend: http://localhost:5001/api/v1
# Nginx: http://localhost
```

**Test Credentials:**
- Email: `superadmin@crm.com`
- Password: `password123`

### 2️⃣ EC2 Production Deployment (Automated - 20 minutes)

```bash
# Connect to EC2
ssh -i your-key.pem ubuntu@your-ec2-ip

# Clone repository
git clone <your-repo-url> crm-app && cd crm-app

# Run automated deployment
./deploy.sh deploy
```

**Or use interactive menu:**
```bash
./deploy.sh
# Select option 1 for full deployment
```

### 3️⃣ EC2 Production Deployment (Manual - 30 minutes)

See detailed guide in `EC2-DOCKER-DEPLOYMENT.md`

## 📋 What Gets Deployed

```
┌─────────────────────────────────────────┐
│         Nginx (80/443)                  │
│     Reverse Proxy + SSL Termination     │
└──────────┬───────────────────┬──────────┘
           │                   │
      ┌────▼────┐         ┌────▼────┐
      │Frontend  │         │Backend   │
      │Next.js   │         │Node.js   │
      │:3000    │         │:5001    │
      └────┬────┘         └────┬────┘
           │                   │
           └─────────┬─────────┘
                     │
          ┌──────────▼──────────┐
          │ PostgreSQL (5432)   │
          │ Database            │
          └─────────────────────┘
          
          ┌─────────────────────┐
          │ Redis (6379)        │
          │ Cache               │
          └─────────────────────┘
```

## 📚 Documentation Structure

### Getting Started
1. **DOCKER-QUICK-START.md** - Start here for quick deployment
2. **DEPLOYMENT-FLOWCHART.md** - Visual step-by-step guide
3. **EC2-DOCKER-DEPLOYMENT.md** - Detailed comprehensive guide

### Verification & Deployment
4. **PRE-DEPLOYMENT-CHECKLIST.md** - Before you deploy
5. **deploy.sh** - Automated deployment script
6. **generate-secrets.sh** - Generate secure secrets

### Reference
7. **DEPLOYMENT-SETUP-SUMMARY.md** - Architecture & file overview
8. **docker-compose.yml** - Service configuration
9. **nginx.conf** - Reverse proxy setup

## 🔑 Key Features

### Automated Setup
- ✅ Single command deployment: `./deploy.sh deploy`
- ✅ Interactive menu for step-by-step control
- ✅ Health checks for all services
- ✅ Database seeding with test data
- ✅ Automatic secret generation

### Production Ready
- ✅ Multi-stage Docker builds for optimization
- ✅ Security hardened (non-root users, health checks)
- ✅ SSL/HTTPS ready with Let's Encrypt support
- ✅ Data persistence with volumes
- ✅ Service dependencies and ordering
- ✅ Comprehensive error logging

### Easy Maintenance
- ✅ Database backup scripts
- ✅ Log viewing and monitoring
- ✅ Service restart capabilities
- ✅ Update and redeploy procedures
- ✅ Troubleshooting guide

## 🔒 Security Implemented

| Feature | Implementation |
|---------|-----------------|
| Secrets | Environment variables, never hardcoded |
| Passwords | Generated with `openssl rand -base64` |
| Docker | Non-root users, resource limits |
| Network | Internal isolation, Nginx reverse proxy |
| Database | Strong password protection |
| SSL/TLS | Let's Encrypt support included |
| Git | .env and .secrets in .gitignore |

## 📖 Common Commands

### View Logs
```bash
docker-compose logs -f                    # All services
docker-compose logs -f backend            # Specific service
docker-compose logs --tail=100            # Last 100 lines
```

### Service Management
```bash
docker-compose ps                         # Service status
docker-compose restart                    # Restart all
docker-compose restart backend            # Restart one
docker-compose down                       # Stop (keeps data)
docker-compose down -v                    # Stop (delete data)
```

### Database Operations
```bash
# Run migrations
docker-compose exec backend npx prisma migrate deploy

# Seed database
docker-compose exec backend npm run seed

# Access database CLI
docker-compose exec postgres psql -U crm_user -d crm_db

# Create backup
docker-compose exec postgres pg_dump -U crm_user crm_db > backup.sql

# Restore from backup
docker-compose exec postgres psql -U crm_user crm_db < backup.sql
```

### Updates & Redeploy
```bash
git pull origin main                      # Get latest code
docker-compose build                      # Rebuild images
docker-compose up -d                      # Start services
docker-compose exec backend npx prisma migrate deploy  # Run migrations
```

## 🐳 Docker Images

### Backend
- **Base:** node:18-alpine
- **Size:** ~200MB
- **Optimization:** Multi-stage build

### Frontend
- **Base:** node:18-alpine
- **Size:** ~250MB
- **Optimization:** Multi-stage build, static export

### PostgreSQL
- **Image:** postgres:15-alpine
- **Size:** ~80MB
- **Features:** Full SQL database

### Redis
- **Image:** redis:7-alpine
- **Size:** ~30MB
- **Features:** Caching, sessions

### Nginx
- **Image:** nginx:alpine
- **Size:** ~40MB
- **Features:** Reverse proxy, SSL, compression

## ⚙️ Environment Variables

### Critical (Must Set)
```
DB_PASSWORD=<strong-password>
REDIS_PASSWORD=<strong-password>
JWT_SECRET=<32-char-random>
JWT_REFRESH_SECRET=<32-char-random>
```

### Important (Should Customize)
```
FRONTEND_URL=<your-domain>
NEXT_PUBLIC_API_URL=<api-domain>
NODE_ENV=production
```

### Optional (Email, AWS, etc.)
```
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
AWS_ACCESS_KEY_ID=<key>
```

## 🧪 Testing Deployment

After deployment, verify:

```bash
# 1. Check services are running
docker-compose ps
# All should show "Up (healthy)"

# 2. Test API
curl http://localhost:5001/api/v1/health
# Should return 200 OK

# 3. Test frontend
curl http://localhost:3000
# Should return HTML

# 4. Test in browser
# Open: http://your-ec2-ip:3000
# Login: superadmin@crm.com / password123

# 5. Check database
docker-compose exec postgres psql -U crm_user -d crm_db -c "SELECT COUNT(*) FROM \"User\";"
# Should show user count > 0

# 6. Check Redis
docker-compose exec redis redis-cli ping
# Should return "PONG"
```

## 📊 System Requirements

### Minimum (Development)
- CPU: 2 cores
- RAM: 4GB
- Storage: 20GB
- OS: Any with Docker support

### Recommended (Production)
- CPU: 4+ cores
- RAM: 8GB+
- Storage: 50GB+ (SSD)
- OS: Ubuntu 22.04 LTS

### AWS EC2 (Recommended)
- Instance: t3.medium or t3.large
- Storage: 30GB+ gp3
- Region: Closest to users
- Type: On-demand or Reserved

## 🔄 Update Workflow

```bash
# 1. Get latest code
git pull origin main

# 2. Build new images
docker-compose build

# 3. Start updated services
docker-compose up -d

# 4. Run any migrations
docker-compose exec backend npx prisma migrate deploy

# 5. Verify
docker-compose ps
```

## 🚨 Troubleshooting Quick Links

| Issue | Solution |
|-------|----------|
| Services won't start | See "Troubleshooting" in EC2-DOCKER-DEPLOYMENT.md |
| Backend can't connect to DB | Check DATABASE_URL, restart services |
| Frontend can't reach backend | Check NEXT_PUBLIC_API_URL, rebuild |
| Database migration fails | Check PostgreSQL logs, verify DATABASE_URL |
| Port already in use | Check what's using the port, change in docker-compose.yml |
| Disk space full | Run `docker system prune -a` |

## 📞 Getting Help

1. **Quick Issues** → Check DOCKER-QUICK-START.md
2. **Detailed Help** → See EC2-DOCKER-DEPLOYMENT.md
3. **Before Deploying** → Review PRE-DEPLOYMENT-CHECKLIST.md
4. **Visualizing Steps** → Check DEPLOYMENT-FLOWCHART.md
5. **System Overview** → Read DEPLOYMENT-SETUP-SUMMARY.md

## ✅ Deployment Checklist

- [ ] Read DOCKER-QUICK-START.md
- [ ] Review EC2-DOCKER-DEPLOYMENT.md
- [ ] Complete PRE-DEPLOYMENT-CHECKLIST.md
- [ ] Generate secrets: `./generate-secrets.sh`
- [ ] Configure .env file
- [ ] Run deployment: `./deploy.sh deploy`
- [ ] Verify services: `docker-compose ps`
- [ ] Test login: superadmin@crm.com / password123
- [ ] Backup database
- [ ] Monitor application
- [ ] Set up SSL certificate
- [ ] Configure monitoring/alerts

## 📝 File Manifest

```
✓ backend/Dockerfile                    (62 lines) - Backend build
✓ frontend/Dockerfile                   (45 lines) - Frontend build
✓ docker-compose.yml                    (170 lines) - Service orchestration
✓ nginx.conf                            (90 lines) - Reverse proxy
✓ .dockerignore                         (20 lines) - Build optimization
✓ .env.backend.example                  (50 lines) - Backend template
✓ .env.frontend.example                 (15 lines) - Frontend template
✓ deploy.sh                             (280 lines) - Deployment automation
✓ generate-secrets.sh                   (35 lines) - Secret generation
✓ EC2-DOCKER-DEPLOYMENT.md              (450 lines) - Complete guide
✓ DOCKER-QUICK-START.md                 (220 lines) - Quick reference
✓ PRE-DEPLOYMENT-CHECKLIST.md           (280 lines) - Verification
✓ DEPLOYMENT-FLOWCHART.md               (320 lines) - Visual guide
✓ DEPLOYMENT-SETUP-SUMMARY.md           (280 lines) - Overview
✓ DOCKER-DEPLOYMENT-README.md           (This file) - Entry point
```

## 🎯 Next Steps

1. **Read** this file completely
2. **Follow** DOCKER-QUICK-START.md for fast setup
3. **Or use** EC2-DOCKER-DEPLOYMENT.md for detailed guide
4. **Execute** `./deploy.sh deploy` for automated deployment
5. **Monitor** logs and services after deployment

## 📌 Important Notes

- ⚠️ **Never commit .env files** - They contain secrets
- ⚠️ **Change default passwords** - Security critical
- ⚠️ **Generate new JWT secrets** - Use `./generate-secrets.sh`
- ⚠️ **Test in staging first** - Before production
- ⚠️ **Backup database** - Before any migration
- ⚠️ **Monitor after deploy** - Watch logs for errors

## 🎉 You're All Set!

Everything needed for complete Docker deployment is ready. Choose your deployment path:

- **5 minutes?** → DOCKER-QUICK-START.md
- **20 minutes (automated)?** → `./deploy.sh deploy`
- **30 minutes (detailed)?** → EC2-DOCKER-DEPLOYMENT.md
- **Verify first?** → PRE-DEPLOYMENT-CHECKLIST.md

---

**Status:** ✅ Production Ready
**Version:** 1.0
**Last Updated:** January 2026
**Support:** See documentation files for detailed help
