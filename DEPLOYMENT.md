# BookMyShow - Deployment Guide

## 🚀 Local Development Setup

### Prerequisites
- Node.js 14+
- MongoDB 4.4+
- Redis 6+
- npm or yarn

### Installation Steps

#### 1. Clone and Setup

```bash
# Navigate to project
cd e:\System_Design\Day1\book_my_show

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

#### 2. Configure Environment Variables

**Backend (.env)**
```bash
cd backend
cp .env.example .env

# Edit .env with your configurations
```

**Frontend (.env)**
```bash
cd ../frontend
cp .env.example .env
```

#### 3. Start Services

**MongoDB**
```bash
# Windows (if using MongoDB Community)
net start MongoDB

# Or run mongod directly
mongod
```

**Redis**
```bash
# Windows (if installed)
redis-server

# Or use WSL/Linux
sudo systemctl start redis-server
```

**Backend Server**
```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

**Frontend (in new terminal)**
```bash
cd frontend
npm start
# Runs on http://localhost:3000
```

---

## 🐳 Docker Deployment

### Option 1: Docker Compose (Recommended)

```bash
cd book_my_show

# Set required environment variables
export STRIPE_SECRET_KEY=sk_...
export REACT_APP_STRIPE_PUBLIC_KEY=pk_...

# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop services
docker-compose down
```

### Option 2: Individual Docker Images

**Build Backend Image**
```bash
cd backend
docker build -t bookmyshow-backend:latest .

# Run backend
docker run -p 5000:5000 \
  -e MONGODB_URI=mongodb://mongodb:27017/bookmyshow \
  -e REDIS_HOST=redis \
  --network bookmyshow-network \
  bookmyshow-backend:latest
```

**Build Frontend Image**
```bash
cd frontend
docker build -t bookmyshow-frontend:latest .

# Run frontend
docker run -p 3000:3000 \
  -e REACT_APP_API_BASE_URL=http://localhost:5000/api \
  --network bookmyshow-network \
  bookmyshow-frontend:latest
```

---

## ☁️ Cloud Deployment

### Deploy to AWS

#### Step 1: Prepare Application

```bash
# Build frontend
cd frontend
npm run build

# Create .dockerignore files
echo "node_modules
npm-debug.log
build" > ../.dockerignore
```

#### Step 2: Push to ECR (Elastic Container Registry)

```bash
# Authenticate with ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  123456789.dkr.ecr.us-east-1.amazonaws.com

# Tag images
docker tag bookmyshow-backend:latest \
  123456789.dkr.ecr.us-east-1.amazonaws.com/bookmyshow-backend:latest

docker tag bookmyshow-frontend:latest \
  123456789.dkr.ecr.us-east-1.amazonaws.com/bookmyshow-frontend:latest

# Push images
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/bookmyshow-backend:latest
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/bookmyshow-frontend:latest
```

#### Step 3: Deploy to ECS/EKS

**Using ECS (Fargate)**
```yaml
# task-definition.json
{
  "family": "bookmyshow-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [
    {
      "name": "bookmyshow-backend",
      "image": "123456789.dkr.ecr.us-east-1.amazonaws.com/bookmyshow-backend:latest",
      "portMappings": [{
        "containerPort": 5000,
        "protocol": "tcp"
      }],
      "environment": [
        {
          "name": "MONGODB_URI",
          "value": "mongodb://docdb:27017/bookmyshow"
        }
      ]
    }
  ]
}
```

### Deploy to Heroku

```bash
# Login to Heroku
heroku login

# Create app
heroku create bookmyshow-backend
heroku create bookmyshow-frontend

# Set environment variables
heroku config:set \
  MONGODB_URI=<your-mongodb-uri> \
  REDIS_URL=<your-redis-url> \
  JWT_SECRET=<your-secret> \
  --app bookmyshow-backend

# Deploy
git push heroku main

# View logs
heroku logs --tail --app bookmyshow-backend
```

### Deploy to DigitalOcean App Platform

```bash
# Create app.yaml
cat > app.yaml << 'EOF'
name: bookmyshow
services:
- name: backend
  github:
    branch: main
    repo: yourusername/bookmyshow
  build_command: cd backend && npm install
  run_command: npm start
  envs:
  - key: MONGODB_URI
    value: ${db.connection_string}
  - key: REDIS_HOST
    value: ${redis.hostname}
  http_port: 5000

- name: frontend
  github:
    branch: main
    repo: yourusername/bookmyshow
  build_command: cd frontend && npm install && npm run build
  http_port: 3000

databases:
- name: mongodb
  engine: MONGODB
  version: "4.4"
  
- name: redis
  engine: REDIS
  version: "6"
EOF

# Deploy
doctl apps create --spec app.yaml
```

---

## 📊 Environment Variables Checklist

### Backend Required
```
✅ MONGODB_URI
✅ REDIS_HOST
✅ REDIS_PORT
✅ JWT_SECRET
✅ STRIPE_SECRET_KEY
✅ CORS_ORIGIN
✅ NODE_ENV
✅ PORT
```

### Frontend Required
```
✅ REACT_APP_API_BASE_URL
✅ REACT_APP_STRIPE_PUBLIC_KEY
```

---

## 🔍 Verification Checklist

### Local Deployment

```bash
# 1. Check MongoDB
mongosh
> db.adminCommand('ping')
# { ok: 1 }

# 2. Check Redis
redis-cli ping
# PONG

# 3. Check Backend
curl http://localhost:5000/health
# { "status": "healthy", ... }

# 4. Check Frontend
curl http://localhost:3000
# Returns HTML

# 5. Test API
curl http://localhost:5000/api
# { "message": "BookMyShow API Server", ... }
```

### Docker Deployment

```bash
# Check containers running
docker ps
# Should show backend, frontend, mongodb, redis

# Check logs
docker logs bookmyshow-backend
docker logs bookmyshow-frontend

# Test connectivity
docker exec bookmyshow-backend curl http://localhost:5000/health
```

---

## 🚀 Production Deployment Best Practices

### 1. Use Environment Variables
```bash
# Store sensitive data in .env
# Never commit .env to git
# Use environment secrets in CI/CD
```

### 2. Enable HTTPS
```bash
# Use Let's Encrypt with nginx
# Or configure in cloud provider
```

### 3. Setup CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Build Docker images
        run: |
          docker build -t bookmyshow-backend ./backend
          docker build -t bookmyshow-frontend ./frontend
      
      - name: Push to registry
        run: |
          docker push bookmyshow-backend:latest
          docker push bookmyshow-frontend:latest
      
      - name: Deploy to production
        run: |
          docker-compose up -d
```

### 4. Setup Monitoring
```javascript
// Add monitoring tools
- DataDog
- New Relic
- Prometheus + Grafana
- CloudWatch (AWS)
```

### 5. Setup Logging
```javascript
// Centralized logging
- ELK Stack (Elasticsearch, Logstash, Kibana)
- Splunk
- CloudWatch Logs (AWS)
```

### 6. Database Backups
```bash
# Automated MongoDB backups
mongodump --uri "mongodb://..." --out /backup/$(date +%Y%m%d)

# Store in S3
aws s3 cp /backup/ s3://backup-bucket/ --recursive

# Schedule with cron
0 2 * * * /home/user/backup-script.sh
```

### 7. Security Hardening
```bash
# Enable MongoDB authentication
mongod --auth

# Enable Redis password
requirepass your_secure_password

# Use VPC for databases
# Restrict database access to backend only

# Enable SSL/TLS for connections
```

---

## 📈 Scaling Configuration

### For 10K Concurrent Users

**Backend**
- 4 instances (Fargate/ECS)
- Load balancer (ALB)
- Auto-scaling group

**Database**
- MongoDB: Primary + 2 replicas
- Connection pool: 30 per instance

**Cache**
- Redis Cluster: 3-5 nodes
- Memory per node: 2GB

**Frontend**
- 2 instances behind CloudFront CDN
- S3 for static assets

---

## 🆘 Troubleshooting

### Backend Won't Start
```bash
# Check MongoDB connection
mongo mongodb://localhost:27017

# Check Redis connection
redis-cli ping

# Check Node version
node --version  # Should be 14+

# Check port 5000 availability
netstat -ano | findstr :5000
```

### Frontend Not Loading
```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check API endpoint in .env
REACT_APP_API_BASE_URL=http://localhost:5000/api

# Check CORS settings in backend
```

### Database Issues
```bash
# Verify MongoDB
mongosh
> show databases

# Verify Redis
redis-cli
> PING
> DBSIZE
```

### Docker Issues
```bash
# Rebuild images
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# Check network
docker network inspect bookmyshow_default
```

---

## 📝 Post-Deployment

### 1. Verify All Components
- [ ] Backend API responding
- [ ] Frontend loading
- [ ] Database connected
- [ ] Redis cache working
- [ ] Payment gateway configured

### 2. Run Tests
```bash
cd backend
npm test

cd ../frontend
npm test
```

### 3. Load Testing
```bash
# Using Apache Bench
ab -n 1000 -c 100 http://localhost:5000/api/movies

# Using wrk
wrk -t4 -c100 -d30s http://localhost:5000/api/movies
```

### 4. Backup Configuration
- [ ] Database backups scheduled
- [ ] Logs aggregation active
- [ ] Monitoring dashboards setup
- [ ] Alerts configured

---

## 🎯 Deployment Timeline

| Phase | Duration | Tasks |
|---|---|---|
| Preparation | 1 hour | Setup env vars, configure secrets |
| Deployment | 30 min | Build, push, deploy containers |
| Testing | 30 min | Run smoke tests, verify APIs |
| Monitoring | 15 min | Setup alerts, verify metrics |
| Go-Live | Immediate | Switch traffic, monitor |

---

**Your BookMyShow application is ready for production! 🚀**
