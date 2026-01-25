# EC2 Deployment - Step-by-Step Visual Guide

## 🎯 Complete Deployment Flow

```
START
  │
  ├─► Step 1: Launch EC2 Instance
  │   ├─ Choose: Ubuntu 22.04 LTS
  │   ├─ Type: t3.medium or larger
  │   ├─ Storage: 30GB+ (gp3)
  │   └─ Security Groups: Open 22, 80, 443
  │
  ├─► Step 2: Connect to EC2
  │   ├─ Get SSH key (.pem file)
  │   ├─ Run: ssh -i key.pem ubuntu@ec2-ip
  │   └─ You're now inside EC2!
  │
  ├─► Step 3: Install Prerequisites
  │   ├─ Update system: apt-get update
  │   ├─ Install Docker: curl -fsSL https://get.docker.com | sh
  │   ├─ Install Compose: Download from GitHub
  │   └─ Install Git: apt-get install git
  │
  ├─► Step 4: Clone Repository
  │   ├─ git clone <repo-url> crm-app
  │   └─ cd crm-app
  │
  ├─► Step 5: Configure Environment
  │   ├─ Copy template: cp .env.backend.example .env
  │   ├─ Edit file: nano .env
  │   ├─ Generate secrets: ./generate-secrets.sh
  │   └─ Update passwords and secrets
  │
  ├─► Step 6: Build Docker Images
  │   ├─ Run: docker-compose build
  │   │   ├─ Builds backend image (5 min)
  │   │   └─ Builds frontend image (5 min)
  │   └─ Total time: ~10 minutes
  │
  ├─► Step 7: Start Services
  │   ├─ Run: docker-compose up -d
  │   ├─ Services starting:
  │   │   ├─ PostgreSQL (5-10 seconds)
  │   │   ├─ Redis (2-5 seconds)
  │   │   ├─ Backend (10-15 seconds)
  │   │   ├─ Frontend (15-20 seconds)
  │   │   └─ Nginx (2-5 seconds)
  │   └─ Total time: ~30 seconds
  │
  ├─► Step 8: Setup Database
  │   ├─ Run: docker-compose exec backend npx prisma migrate deploy
  │   ├─ This runs pending migrations
  │   └─ Run: docker-compose exec backend npm run seed
  │       └─ Creates test users and sample data
  │
  ├─► Step 9: Verify Deployment
  │   ├─ Check services: docker-compose ps
  │   │   └─ All should show "Up (healthy)" ✓
  │   ├─ Test API: curl http://localhost:5001/api/v1/health
  │   │   └─ Should return 200 ✓
  │   ├─ Test Frontend: curl http://localhost:3000
  │   │   └─ Should return HTML ✓
  │   └─ Test Login:
  │       ├─ Open: http://ec2-ip:3000
  │       ├─ Email: superadmin@crm.com
  │       ├─ Password: password123
  │       └─ Should login successfully ✓
  │
  ├─► Step 10: Setup Domain & SSL (Optional)
  │   ├─ Point DNS A record to EC2 IP
  │   ├─ Install certbot: apt-get install certbot
  │   ├─ Get certificate: certbot certonly --standalone -d domain.com
  │   ├─ Copy certs: cp /etc/letsencrypt/live/domain.com/* ssl/
  │   ├─ Update nginx.conf with domain
  │   └─ Restart: docker-compose restart nginx
  │
  └─► SUCCESS! ✅
      Application deployed and running!
```

---

## ⏱️ Time Breakdown

| Step | Task | Time |
|------|------|------|
| 1 | EC2 Instance Launch | 5 min |
| 2 | SSH Connect | 1 min |
| 3 | Prerequisites Install | 10 min |
| 4 | Clone Repository | 2 min |
| 5 | Configure Environment | 5 min |
| 6 | Build Docker Images | 10 min |
| 7 | Start Services | 1 min |
| 8 | Setup Database | 3 min |
| 9 | Verify Deployment | 5 min |
| 10 | SSL Setup (optional) | 5 min |
| **TOTAL** | **Complete Deployment** | **~47 min** |

*Note: Can be faster with automated script: `./deploy.sh deploy` (~20 min)*

---

## 📊 Service Startup Order

```
Time 0s:    docker-compose up -d
            │
            ├─► PostgreSQL starts
            │   ├─ Initializing... (5-10s)
            │   └─ Healthy at ~15s
            │
            ├─► Redis starts
            │   ├─ Initializing... (2-3s)
            │   └─ Healthy at ~5s
            │
            ├─► Backend starts
            │   ├─ Waits for PostgreSQL... (10s)
            │   ├─ Waits for Redis... (5s)
            │   ├─ Starting server... (5s)
            │   └─ Healthy at ~25s
            │
            ├─► Frontend starts
            │   ├─ Building... (5-10s)
            │   ├─ Starting... (3s)
            │   └─ Healthy at ~20s
            │
            └─► Nginx starts
                ├─ Loading config... (2s)
                └─ Ready at ~5s

Time 30s:   All services healthy ✓
            Ready for database operations
```

---

## 🔍 Health Check Indicators

```
PostgreSQL Health
├─ Starts with port 5432
├─ Initializes database
├─ Ready when: pg_isready returns 0
└─ Status: Healthy ✓

Redis Health
├─ Starts with port 6379
├─ Loads data
├─ Ready when: PING returns PONG
└─ Status: Healthy ✓

Backend Health
├─ Starts with port 5001
├─ Connects to database
├─ Connects to Redis
├─ Ready when: /api/v1/health returns 200
└─ Status: Healthy ✓

Frontend Health
├─ Starts with port 3000
├─ Loads assets
├─ Connects to API
├─ Ready when: / returns 200
└─ Status: Healthy ✓

Nginx Health
├─ Starts with port 80/443
├─ Routes requests
├─ Ready when: Responds to requests
└─ Status: Healthy ✓
```

---

## 🧪 Testing Workflow

```
After "docker-compose up -d":

1️⃣  Wait 10 seconds
    └─ Services initializing

2️⃣  Check service status
    └─ docker-compose ps
    └─ All should be "Up (healthy)"

3️⃣  View logs (optional)
    └─ docker-compose logs -f
    └─ Look for errors/warnings
    └─ Press Ctrl+C to exit

4️⃣  Test database
    └─ docker-compose exec backend npm run seed
    └─ Wait for "Seeding completed" message

5️⃣  Test API endpoint
    └─ curl http://localhost:5001/api/v1/health
    └─ Should return JSON: {"status": "ok"}

6️⃣  Test in browser
    └─ Open: http://your-ec2-ip:3000
    └─ Should show login page
    └─ No errors in browser console

7️⃣  Test login
    └─ Email: superadmin@crm.com
    └─ Password: password123
    └─ Should redirect to dashboard

8️⃣  Verify database
    └─ docker-compose exec postgres psql -U crm_user -d crm_db
    └─ SELECT COUNT(*) FROM "User";
    └─ Should show user count > 0

9️⃣  Verify Redis
    └─ docker-compose exec redis redis-cli
    └─ PING
    └─ Should return "PONG"

✅  All tests passed = Deployment successful!
```

---

## 🚨 Common Issues & Solutions

### Issue 1: Services not starting
```
Symptom: docker-compose ps shows "exited" status

Solution:
  1. Check logs: docker-compose logs [service-name]
  2. Common causes:
     - Wrong .env values
     - Port already in use
     - Insufficient disk space
  3. Fix and restart: docker-compose restart
```

### Issue 2: Backend can't connect to database
```
Symptom: Backend logs show connection error

Solution:
  1. Verify PostgreSQL is running: docker-compose ps postgres
  2. Check DATABASE_URL in .env
  3. Verify password in .env matches docker-compose.yml
  4. Restart: docker-compose restart backend postgres
```

### Issue 3: Frontend can't reach backend
```
Symptom: Frontend shows "Network error"

Solution:
  1. Check NEXT_PUBLIC_API_URL in .env
  2. For local: http://localhost:5001/api/v1
  3. For EC2: http://your-ec2-ip:5001/api/v1
  4. Rebuild frontend: docker-compose build frontend
  5. Restart: docker-compose restart frontend
```

### Issue 4: Database migration fails
```
Symptom: "npx prisma migrate deploy" fails

Solution:
  1. Check PostgreSQL is healthy: docker-compose logs postgres
  2. Verify DATABASE_URL is correct
  3. Check migrations folder has files
  4. Try: docker-compose exec backend npx prisma migrate reset
  5. Then: docker-compose exec backend npm run seed
```

### Issue 5: Disk space full
```
Symptom: "No space left on device"

Solution:
  1. Check usage: df -h
  2. Remove old images: docker system prune -a
  3. Remove old containers: docker container prune
  4. Clear logs: docker logs --clear $(docker ps -q)
  5. Extend EC2 storage if needed
```

---

## 📋 Pre-Deployment Checklist (Quick Version)

```
AWS EC2 Setup
☐ Instance launched (Ubuntu 22.04 LTS)
☐ Security groups configured (ports 22, 80, 443)
☐ SSH key securely stored
☐ Elastic IP assigned (recommended)

SSH & Installation
☐ SSH connection working
☐ Docker installed: docker --version
☐ Compose installed: docker-compose --version
☐ Git installed: git --version

Repository & Configuration
☐ Repository cloned
☐ .env file created from template
☐ Passwords changed (use ./generate-secrets.sh)
☐ JWT secrets generated
☐ Database password is strong (16+ chars)

Docker Deployment
☐ docker-compose config ✓ (no errors)
☐ docker-compose build ✓ (images built)
☐ docker-compose up -d ✓ (services running)
☐ docker-compose ps ✓ (all healthy)

Database Setup
☐ Migrations run: npx prisma migrate deploy
☐ Database seeded: npm run seed
☐ User count verified in database

Testing
☐ Backend health: curl http://localhost:5001/api/v1/health
☐ Frontend loads: curl http://localhost:3000
☐ Nginx proxy: curl http://localhost
☐ Login works: superadmin@crm.com / password123
☐ No errors in logs: docker-compose logs

Optional Setup
☐ Domain DNS configured (if using domain)
☐ SSL certificate installed (Let's Encrypt)
☐ Nginx restarted with SSL config
☐ HTTPS redirect working

Final Verification
☐ All services healthy: docker-compose ps
☐ No critical errors in logs
☐ Application accessible and working
☐ Database backup created
☐ Backup verification tested

DEPLOYMENT READY ✅
```

---

## 🔄 Automated Deployment (Fastest Method)

```bash
# After connecting to EC2:

1. cd crm-app

2. ./deploy.sh

   Select option: 1 (Full Deployment)
   
   This will automatically:
   ├─ Check prerequisites ✓
   ├─ Setup environment ✓
   ├─ Build images ✓
   ├─ Start services ✓
   ├─ Setup database ✓
   ├─ Verify everything ✓
   └─ Show summary ✓

3. Script completes in ~20 minutes

4. Access application at http://your-ec2-ip:3000
```

---

## 📞 Emergency Procedures

### Restart All Services
```bash
docker-compose restart
```

### Restart Specific Service
```bash
docker-compose restart backend
```

### View Real-time Logs
```bash
docker-compose logs -f
docker-compose logs -f backend  # Specific service
```

### Stop All Services (keeps data)
```bash
docker-compose down
```

### Hard Reset (DELETES ALL DATA)
```bash
docker-compose down -v
```

### Emergency Rollback (from backup)
```bash
docker-compose exec postgres psql -U crm_user crm_db < backup-file.sql
```

---

## ✅ Post-Deployment Checklist

- [ ] Application accessible from browser
- [ ] Login works with test credentials
- [ ] Database has test data
- [ ] All services showing "healthy"
- [ ] No critical errors in logs
- [ ] Team notified of deployment
- [ ] DNS/domain working (if applicable)
- [ ] SSL certificate active (if applicable)
- [ ] Backups verified
- [ ] Monitoring configured
- [ ] Support team trained
- [ ] Documentation updated

---

**Last Updated:** January 2026
**Version:** 1.0
**Status:** Ready for Production Deployment ✅
