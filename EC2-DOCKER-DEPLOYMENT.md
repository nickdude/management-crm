# CRM Application - EC2 Docker Deployment Guide

Complete guide to deploy the CRM application (Frontend, Backend, PostgreSQL, Redis) on AWS EC2 using Docker.

## Prerequisites

- AWS EC2 instance (Ubuntu 22.04 LTS recommended)
- SSH key pair configured
- Security Groups allowing:
  - Port 22 (SSH)
  - Port 80 (HTTP)
  - Port 443 (HTTPS)
  - Port 3000 (Frontend - optional, if not behind Nginx)
  - Port 5001 (Backend - optional, if not behind Nginx)

## Step 1: Launch and Connect to EC2 Instance

### 1.1 Launch EC2 Instance
```bash
# Instance specifications recommended:
# - Type: t3.medium or t3.large
# - Storage: 30GB+ (gp3)
# - AMI: Ubuntu 22.04 LTS (ami-xxxxxxxx)
# - Security Group: Custom with ports 22, 80, 443 open
```

### 1.2 Connect via SSH
```bash
chmod 400 your-key-pair.pem
ssh -i your-key-pair.pem ubuntu@your-ec2-public-ip
```

## Step 2: Install Prerequisites on EC2

### 2.1 Update System
```bash
sudo apt-get update
sudo apt-get upgrade -y
```

### 2.2 Install Docker
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add ubuntu user to docker group (to avoid sudo)
sudo usermod -aG docker ubuntu

# Apply group changes
newgrp docker

# Verify Docker installation
docker --version
```

### 2.3 Install Docker Compose
```bash
# Download latest version
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose

# Make executable
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker-compose --version
```

### 2.4 Install Git
```bash
sudo apt-get install -y git
```

## Step 3: Clone and Prepare Application

### 3.1 Clone Repository
```bash
# Navigate to home directory
cd ~

# Clone your repository
git clone <your-repository-url> crm-app
cd crm-app
```

### 3.2 Set Up Environment Files
```bash
# Create .env file from template
cp .env.backend.example .env.backend

# Create frontend .env (for frontend service)
cp .env.frontend.example .env.frontend
```

### 3.3 Configure Environment Variables

#### 3.3.1 Backend Environment (.env file in root)
```bash
# Create or edit the .env file
cat > .env << 'EOF'
# Database
DB_USER=crm_user
DB_PASSWORD=GenerateStrongPassword123!@#
DB_NAME=crm_db
DB_PORT=5432

# Redis
REDIS_PASSWORD=GenerateStrongRedisPassword456!@#
REDIS_PORT=6379

# Server
NODE_ENV=production
BACKEND_PORT=5001

# Frontend
FRONTEND_URL=https://your-domain.com

# JWT (GENERATE NEW SECURE TOKENS)
JWT_SECRET=$(openssl rand -base64 32)
JWT_REFRESH_SECRET=$(openssl rand -base64 32)
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

# Email (Optional - configure for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@yourcrm.com

# Frontend Port
FRONTEND_PORT=3000

# Nginx setup
NEXT_PUBLIC_API_URL=http://your-domain.com/api/v1
# or for IP: http://your-ec2-ip/api/v1
EOF
```

**Important Security Notes:**
- Generate strong, unique passwords using: `openssl rand -base64 32`
- Never commit `.env` file to version control
- Change default passwords before production deployment

#### 3.3.2 Optional: Create .env.production for Frontend
```bash
cat > .env.production << 'EOF'
NEXT_PUBLIC_API_URL=http://your-domain.com/api/v1
NEXT_PUBLIC_TENANT_ID=default
NODE_ENV=production
EOF
```

## Step 4: Build and Deploy with Docker Compose

### 4.1 Verify Docker Compose File
```bash
# Check docker-compose.yml syntax
docker-compose config

# Check for any errors
```

### 4.2 Build Docker Images
```bash
# Build all images (frontend and backend)
docker-compose build

# This process may take 5-10 minutes
```

### 4.3 Start Services
```bash
# Start all services in detached mode
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

### 4.4 Database Setup and Seeding
```bash
# Run Prisma migrations
docker-compose exec backend npx prisma migrate deploy

# Seed the database with test data
docker-compose exec backend npm run seed

# Verify database connection
docker-compose exec postgres psql -U crm_user -d crm_db -c "SELECT COUNT(*) FROM \"User\";"
```

## Step 5: Verify Deployment

### 5.1 Check Service Health
```bash
# Check all services are running
docker-compose ps

# Expected output:
# NAME              STATUS
# crm-postgres      Up (healthy)
# crm-redis         Up (healthy)
# crm-backend       Up (healthy)
# crm-frontend      Up (healthy)
# crm-nginx         Up
```

### 5.2 Test Endpoints
```bash
# Test backend health
curl http://localhost:5001/api/v1/health

# Test frontend (should return HTML)
curl http://localhost:3000

# Test Nginx reverse proxy
curl http://localhost/health
```

### 5.3 Test Login
Open browser and navigate to:
```
http://your-ec2-public-ip:3000
or
http://your-ec2-public-ip (via Nginx)
```

**Test Credentials:**
```
Email: superadmin@crm.com
Password: password123

Or:
Email: admin1@techsolutions.com
Password: password123
```

## Step 6: Domain and SSL Setup (Recommended)

### 6.1 Point Domain to EC2
```bash
# Update DNS A record to point to EC2 Elastic IP
# DNS Provider → Add A Record → your-domain.com → EC2-Public-IP
```

### 6.2 Install SSL Certificate (Let's Encrypt)
```bash
# Install Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot certonly --standalone -d your-domain.com -d www.your-domain.com

# Certificate location: /etc/letsencrypt/live/your-domain.com/
```

### 6.3 Update Nginx Configuration
```bash
# Copy certificates to nginx directory
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ./ssl/cert.pem
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ./ssl/key.pem
sudo chown -R ubuntu:ubuntu ./ssl

# Uncomment SSL sections in nginx.conf
# Update server_name directive with your domain
```

### 6.4 Restart Nginx
```bash
docker-compose restart nginx
```

## Step 7: Configure Auto-Renewal

### 7.1 SSL Certificate Auto-Renewal
```bash
# Create renewal script
cat > ~/renew-ssl.sh << 'EOF'
#!/bin/bash
certbot renew --quiet
cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ~/crm-app/ssl/cert.pem
cp /etc/letsencrypt/live/your-domain.com/privkey.pem ~/crm-app/ssl/key.pem
sudo chown ubuntu:ubuntu ~/crm-app/ssl/*
cd ~/crm-app && docker-compose restart nginx
EOF

# Make executable
chmod +x ~/renew-ssl.sh

# Add to crontab (run daily at 3 AM)
crontab -e

# Add this line:
0 3 * * * ~/renew-ssl.sh
```

## Step 8: Monitoring and Maintenance

### 8.1 View Logs
```bash
# Real-time logs for all services
docker-compose logs -f

# Last 100 lines
docker-compose logs --tail=100

# Specific service
docker-compose logs -f backend
```

### 8.2 Database Backup
```bash
# Create backup directory
mkdir -p ~/crm-backups

# Create database dump
docker-compose exec postgres pg_dump -U crm_user crm_db > ~/crm-backups/backup-$(date +%Y%m%d-%H%M%S).sql

# Backup volume data
docker run --rm -v crm_postgres_data:/data -v ~/crm-backups:/backup alpine tar czf /backup/postgres-volume-$(date +%Y%m%d-%H%M%S).tar.gz -C /data .
```

### 8.3 Restore from Backup
```bash
# Restore database
docker-compose exec postgres psql -U crm_user crm_db < ~/crm-backups/backup-YYYYMMDD-HHMMSS.sql
```

### 8.4 Update Application
```bash
cd ~/crm-app

# Pull latest code
git pull origin main

# Rebuild images
docker-compose build

# Restart services
docker-compose up -d

# Run migrations if any
docker-compose exec backend npx prisma migrate deploy
```

### 8.5 View Resource Usage
```bash
# Docker stats (CPU, memory, network)
docker stats

# Disk usage
df -h
```

## Step 9: Troubleshooting

### 9.1 Backend Connection Errors
```bash
# Check backend logs
docker-compose logs backend

# Verify database connection
docker-compose exec backend node -e "
const db = require('./src/config/database');
db.user.count().then(count => {
  console.log('Database connected. Users:', count);
  process.exit(0);
}).catch(err => {
  console.error('Database error:', err.message);
  process.exit(1);
});
"

# Restart backend
docker-compose restart backend
```

### 9.2 Frontend Cannot Reach Backend
```bash
# Verify backend is running
docker-compose ps backend

# Check network connectivity
docker-compose exec frontend curl http://backend:5001/api/v1/health

# Verify environment variable
docker-compose exec frontend env | grep API_URL
```

### 9.3 Database Connection Issues
```bash
# Test database directly
docker-compose exec postgres psql -U crm_user -d crm_db -c "SELECT version();"

# Check logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

### 9.4 Insufficient Disk Space
```bash
# Check disk usage
df -h

# Clean up Docker (removes unused containers/images)
docker system prune -a --volumes
```

### 9.5 Port Already in Use
```bash
# Find process using port
sudo lsof -i :80
sudo lsof -i :3000
sudo lsof -i :5001

# Kill process (if needed)
sudo kill -9 <PID>
```

## Step 10: Production Security Checklist

- [ ] Changed all default passwords in `.env`
- [ ] Generated new JWT secrets with `openssl rand -base64 32`
- [ ] Configured SSL certificate with Let's Encrypt
- [ ] Updated Nginx to use HTTPS
- [ ] Disabled debug mode (`NODE_ENV=production`)
- [ ] Set up regular database backups
- [ ] Configured SMTP for email notifications
- [ ] Set up CloudWatch monitoring (optional)
- [ ] Configured Security Groups to allow only necessary ports
- [ ] Set up automatic SSL renewal
- [ ] Reviewed environment variables for secrets
- [ ] Tested login with production credentials
- [ ] Set up monitoring/alerting

## Step 11: Performance Optimization

### 11.1 Enable Gzip Compression
```bash
# Already enabled in nginx.conf
# Verify:
curl -I -H "Accept-Encoding: gzip" http://your-domain.com
```

### 11.2 Configure CDN (Optional)
```bash
# Use CloudFront or similar CDN for static assets
# Update frontend NEXT_PUBLIC_API_URL to use CDN for images/static files
```

### 11.3 Set Resource Limits in Docker
```yaml
# Update docker-compose.yml services with:
deploy:
  resources:
    limits:
      cpus: '1'
      memory: 1G
    reservations:
      cpus: '0.5'
      memory: 512M
```

## Quick Commands Reference

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Restart specific service
docker-compose restart backend

# View all logs
docker-compose logs -f

# Execute command in container
docker-compose exec backend npm run seed

# Remove all containers and volumes (WARNING: deletes data)
docker-compose down -v

# Check service status
docker-compose ps

# Rebuild images
docker-compose build --no-cache

# Pull latest changes and redeploy
git pull && docker-compose build && docker-compose up -d
```

## Support & Troubleshooting

For common issues, check:
- Docker logs: `docker-compose logs`
- Docker documentation: https://docs.docker.com
- Docker Compose reference: https://docs.docker.com/compose/compose-file
- Prisma documentation: https://www.prisma.io/docs

## Next Steps

1. Configure email notifications
2. Set up automated backups
3. Configure monitoring (AWS CloudWatch, Datadog, etc.)
4. Set up log aggregation (AWS CloudWatch Logs, ELK Stack)
5. Configure auto-scaling (if using Kubernetes or AWS ECS)
6. Set up CI/CD pipeline for automated deployments

---

**Last Updated:** January 2026
**Version:** 1.0
