# Quick Docker Deployment Guide

## For Local Development (Mac/Linux/Windows)

### Prerequisites
- Docker Desktop installed and running
- Git installed

### Quick Start (5 minutes)

```bash
# 1. Clone repository
git clone <your-repo-url> && cd crm

# 2. Create environment file
cp .env.backend.example .env

# 3. Update .env with secure passwords (optional but recommended)
# Change: DB_PASSWORD, REDIS_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET

# 4. Start all services
docker-compose up -d

# 5. Wait 10 seconds for services to start, then seed database
docker-compose exec backend npm run seed

# 6. Open in browser
# Frontend: http://localhost:3000
# Backend API: http://localhost:5001/api/v1
# Nginx Reverse Proxy: http://localhost
```

### Test Credentials
```
Email: superadmin@crm.com
Password: password123
```

### Common Commands

```bash
# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres

# Stop services
docker-compose down

# Remove everything including data
docker-compose down -v

# Rebuild images after code changes
docker-compose build && docker-compose up -d

# Run migrations
docker-compose exec backend npx prisma migrate deploy

# Access database CLI
docker-compose exec postgres psql -U crm_user -d crm_db

# Access Redis CLI
docker-compose exec redis redis-cli
```

---

## For EC2 Production Deployment

### Prerequisites
- AWS EC2 instance (Ubuntu 22.04 LTS)
- SSH key configured
- Security Groups: ports 22, 80, 443 open

### Automated Deployment (Recommended)

```bash
# 1. Connect to EC2
ssh -i your-key.pem ubuntu@your-ec2-ip

# 2. Clone repository
git clone <your-repo-url> crm-app && cd crm-app

# 3. Run deployment script
./deploy.sh

# Follow the interactive menu or run:
./deploy.sh deploy
```

### Manual Deployment

```bash
# 1. SSH into EC2
ssh -i your-key.pem ubuntu@your-ec2-ip

# 2. Install Docker and Docker Compose
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker ubuntu
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
newgrp docker

# 3. Clone and setup
git clone <your-repo-url> crm-app && cd crm-app

# 4. Create environment file
cp .env.backend.example .env

# 5. Edit .env with strong passwords
nano .env

# 6. Build and start services
docker-compose build
docker-compose up -d

# 7. Wait for services to start (10-15 seconds)
sleep 15

# 8. Run migrations and seed
docker-compose exec backend npx prisma migrate deploy
docker-compose exec backend npm run seed

# 9. Verify deployment
docker-compose ps
curl http://localhost:5001/api/v1/health
```

### Access Application

```
Frontend: http://your-ec2-ip:3000
Backend API: http://your-ec2-ip:5001/api/v1
Via Nginx: http://your-ec2-ip
```

### SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Create directories
mkdir -p ssl

# Obtain certificate (choose option 1 - standalone)
sudo certbot certonly --standalone -d your-domain.com

# Copy to project
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ssl/cert.pem
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ssl/key.pem
sudo chown ubuntu:ubuntu ssl/*

# Uncomment SSL in nginx.conf and restart
docker-compose restart nginx
```

### Database Backup

```bash
# Create backup
docker-compose exec postgres pg_dump -U crm_user crm_db > backup-$(date +%Y%m%d-%H%M%S).sql

# Restore from backup
docker-compose exec postgres psql -U crm_user crm_db < backup-file.sql
```

### Update & Redeploy

```bash
# Pull latest code
git pull origin main

# Rebuild and restart
docker-compose build
docker-compose up -d

# Run migrations if needed
docker-compose exec backend npx prisma migrate deploy
```

### Monitoring

```bash
# Check resource usage
docker stats

# View recent logs
docker-compose logs --tail=100

# Health check all services
for service in postgres redis backend frontend; do
  echo "Checking $service..."
  docker-compose exec $service true && echo "✅ $service OK" || echo "❌ $service FAILED"
done
```

### Troubleshooting

```bash
# View detailed logs
docker-compose logs service-name

# Check database connection
docker-compose exec backend node -e "require('./src/config/database').user.count().then(c => console.log('OK:', c)).catch(e => console.error('ERROR:', e.message))"

# Restart specific service
docker-compose restart backend

# Check port usage
sudo lsof -i :80
sudo lsof -i :3000
sudo lsof -i :5001

# Restart all services
docker-compose restart
```

---

## Environment Variables Explained

| Variable | Purpose | Example |
|----------|---------|---------|
| `DB_USER` | PostgreSQL username | `crm_user` |
| `DB_PASSWORD` | PostgreSQL password | `SecurePassword123!@#` |
| `DB_NAME` | Database name | `crm_db` |
| `REDIS_PASSWORD` | Redis password | `RedisPass123!@#` |
| `JWT_SECRET` | JWT signing key | Generated with `openssl rand -base64 32` |
| `FRONTEND_URL` | Frontend domain | `https://yourapp.com` |
| `SMTP_HOST` | Email server | `smtp.gmail.com` |
| `NODE_ENV` | Environment | `production` |

## Performance Tips

1. **Use named volumes** - ensures data persistence across restarts
2. **Enable Gzip** - already configured in nginx.conf
3. **Set resource limits** - in docker-compose.yml deploy section
4. **Use production Node** - set NODE_ENV=production
5. **Database indexing** - check Prisma migrations
6. **Cache strategy** - Redis is configured for caching
7. **CDN for static files** - optional, configure in frontend

## Security Checklist

- [ ] Changed all default passwords
- [ ] Generated new JWT secrets
- [ ] Enabled HTTPS with SSL
- [ ] Set NODE_ENV=production
- [ ] Configured firewall rules
- [ ] Enabled database backups
- [ ] Restricted SSH access
- [ ] Set strong DB password
- [ ] Updated nginx configuration
- [ ] Disabled debug logging

## Support

For detailed guide: See `EC2-DOCKER-DEPLOYMENT.md`
For issues: Check docker logs with `docker-compose logs`
