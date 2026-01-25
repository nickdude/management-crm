# Pre-Deployment Checklist

Complete this checklist before deploying to production on EC2.

## Code Preparation

- [ ] All environment variables are configured in `.env`
- [ ] Database migrations are up to date
- [ ] Database seeding script is ready
- [ ] Dependencies are pinned to specific versions
- [ ] All sensitive data is moved to environment variables
- [ ] API endpoints are tested and working
- [ ] Frontend API URL is configurable

## Security Configuration

- [ ] Generated new JWT secrets using `./generate-secrets.sh`
- [ ] Set strong database password (min 16 characters)
- [ ] Set strong Redis password (min 16 characters)
- [ ] Changed all default credentials
- [ ] Set `NODE_ENV=production`
- [ ] Disabled debug logging in production
- [ ] Configured CORS properly
- [ ] API rate limiting is enabled
- [ ] HTTPS/SSL certificate is ready (or plan to use Let's Encrypt)
- [ ] Security headers are configured in Nginx
- [ ] `.env` file is in `.gitignore`
- [ ] `.secrets*` files are in `.gitignore`

## Docker Configuration

- [ ] Backend Dockerfile is production-ready
- [ ] Frontend Dockerfile is optimized for Next.js
- [ ] docker-compose.yml is configured correctly
- [ ] All services have health checks
- [ ] Resource limits are set appropriately
- [ ] Volumes are configured for data persistence
- [ ] `.dockerignore` file is created
- [ ] Multi-stage builds are used where applicable

## Database

- [ ] PostgreSQL is configured with strong password
- [ ] Database name and user are set
- [ ] Backup strategy is planned
- [ ] Restoration procedure is tested
- [ ] Indexes are created for performance
- [ ] Connection pooling is enabled
- [ ] Database logs are configured

## Nginx Configuration

- [ ] Reverse proxy routes are configured
- [ ] Gzip compression is enabled
- [ ] SSL certificate paths are correct
- [ ] HTTPS redirect is configured
- [ ] Security headers are added
- [ ] Caching headers are set appropriately
- [ ] Health check endpoint is configured

## AWS EC2 Setup

- [ ] EC2 instance type is appropriate (t3.medium or larger)
- [ ] Storage is sufficient (30GB+ recommended)
- [ ] Operating system is Ubuntu 22.04 LTS
- [ ] Security groups allow:
  - [ ] Port 22 (SSH) from your IP
  - [ ] Port 80 (HTTP) from anywhere
  - [ ] Port 443 (HTTPS) from anywhere
- [ ] Key pair is securely stored
- [ ] Elastic IP is assigned (recommended)
- [ ] CloudWatch monitoring is enabled
- [ ] Auto-recovery is enabled

## Pre-Deployment Verification

- [ ] Run `docker-compose config` to validate YAML syntax
- [ ] Run `docker-compose build` locally to test builds
- [ ] Run `docker-compose up -d` locally to test full stack
- [ ] Test login with test credentials locally
- [ ] Verify all API endpoints work
- [ ] Check database seeding works correctly
- [ ] Verify file uploads work
- [ ] Test email notifications (if configured)

## Network & Domain

- [ ] Domain name is registered and active
- [ ] DNS A record points to EC2 public IP
- [ ] DNS propagation is complete (check with `nslookup`)
- [ ] SSL certificate is obtained from Let's Encrypt
- [ ] Certificate auto-renewal is configured

## Monitoring & Logging

- [ ] CloudWatch Logs are configured
- [ ] CloudWatch Alarms are set up for:
  - [ ] High CPU usage
  - [ ] High memory usage
  - [ ] Low disk space
  - [ ] Service failures
- [ ] Log retention policy is set (recommend 30 days)
- [ ] Log rotation is configured in application

## Backup & Disaster Recovery

- [ ] Automated database backups are scheduled
- [ ] Backup storage location is configured
- [ ] Backup retention policy is set
- [ ] Restore procedure is documented
- [ ] Backup restore test is performed
- [ ] Disaster recovery plan is documented

## Performance & Scaling

- [ ] Database query performance is reviewed
- [ ] API response times are acceptable
- [ ] Frontend page load times are good
- [ ] CDN is configured for static assets (optional)
- [ ] Caching strategy is implemented
- [ ] Load testing results are reviewed

## Documentation

- [ ] Deployment guide is updated
- [ ] Environment variables are documented
- [ ] API documentation is available
- [ ] Troubleshooting guide is created
- [ ] Runbook for common issues is prepared
- [ ] Emergency contact procedures are documented

## Final Checks (Before Go-Live)

- [ ] Team has reviewed deployment plan
- [ ] Rollback procedure is documented
- [ ] Communication plan is ready (notify users)
- [ ] Support team is trained on the system
- [ ] Database backup before first deployment ✓
- [ ] Deployment window is scheduled during low-traffic time
- [ ] Health check script is tested
- [ ] All services are verified to be running
- [ ] Test login works on production
- [ ] API endpoints respond correctly
- [ ] No errors in logs
- [ ] Frontend loads without issues
- [ ] File uploads work correctly

## Post-Deployment (After Go-Live)

- [ ] Monitor application for errors
- [ ] Check CloudWatch metrics
- [ ] Verify automated backups ran
- [ ] Monitor SSL certificate expiration
- [ ] Review access logs for any issues
- [ ] Confirm users can access the application
- [ ] Check email notifications are working
- [ ] Verify analytics/monitoring are working
- [ ] Document any issues that occurred
- [ ] Plan post-deployment review meeting

---

## Deployment Day Timeline

### Pre-Deployment (2 hours before)
- [ ] Final code review
- [ ] Verify all systems are ready
- [ ] Notify team of deployment
- [ ] Ensure backup is recent
- [ ] Connect to EC2 instance

### Deployment (Execution)
- [ ] Stop current services (if applicable)
- [ ] Create database backup
- [ ] Pull latest code
- [ ] Build Docker images
- [ ] Start new services
- [ ] Run migrations
- [ ] Verify health checks
- [ ] Test login
- [ ] Test core functionality

### Post-Deployment (1 hour after)
- [ ] Monitor logs for errors
- [ ] Verify all services are running
- [ ] Check database integrity
- [ ] Test various user scenarios
- [ ] Monitor system resources
- [ ] Confirm SSL certificate works
- [ ] Document deployment summary

---

## Quick Reference

```bash
# Generate secrets
./generate-secrets.sh

# Validate Docker configuration
docker-compose config

# Build and test locally
docker-compose build && docker-compose up -d

# Connect to EC2
ssh -i key.pem ubuntu@ec2-ip

# Deploy on EC2
./deploy.sh deploy

# View logs
docker-compose logs -f

# Create backup before deployment
docker-compose exec postgres pg_dump -U crm_user crm_db > backup-production.sql
```

---

**Last Updated:** January 2026
**Status:** Ready for deployment
