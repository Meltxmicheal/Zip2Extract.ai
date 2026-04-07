# 📋 Deployment Checklist - Cloud Upload System

## Pre-Deployment Verification

### Code Quality
- [ ] All files created and in correct locations
- [ ] No syntax errors in any backend files
- [ ] No syntax errors in modified frontend files
- [ ] All imports resolve correctly
- [ ] No circular dependencies

### File Checklist
- [ ] `backend/config/aws.js` exists
- [ ] `backend/middleware/uploadMiddleware.js` exists
- [ ] `backend/controllers/uploadController.js` exists
- [ ] `backend/services/zipProcessor.js` exists
- [ ] `backend/routes/upload.js` exists
- [ ] `backend/models/User.js` has uploadHistorySchema
- [ ] `backend/server.js` has upload routes registered
- [ ] `frontend/src/pages/DashboardPage.jsx` has polling logic
- [ ] `.env.example` has AWS variables
- [ ] Documentation files created (AWS_SETUP.md, CLOUD_UPLOAD.md, etc.)

---

## AWS Configuration

### Account Setup
- [ ] AWS account created
- [ ] AWS credentials obtained (Access Key ID & Secret)
- [ ] AWS region selected (recommend: `us-east-1`)
- [ ] Billing alert set up (under $100/month)

### S3 Bucket Creation
- [ ] S3 bucket created
- [ ] Bucket name noted (e.g., `my-zip2extract-uploads`)
- [ ] Region matches AWS_REGION (e.g., `us-east-1`)
- [ ] Versioning enabled
- [ ] Server-side encryption enabled
- [ ] Block public access enabled

### IAM Configuration
- [ ] IAM user created with S3 access
- [ ] Access Key ID generated
- [ ] Secret Access Key saved securely
- [ ] Permissions include: `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`

### CORS Configuration (if frontend is different domain)
- [ ] S3 bucket CORS configured
- [ ] Allowed origins include frontend domain
- [ ] Allowed methods: GET, HEAD, PUT, POST, DELETE
- [ ] Allowed headers: *
- [ ] Max age: 3000

### S3 Bucket Policy
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowObjects",
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::ACCOUNT_ID:user/zip2extract-user"
      },
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::my-bucket/*"
    }
  ]
}
```
- [ ] Bucket policy configured
- [ ] Principal ARN updated with IAM user ARN

---

## Environment Setup

### Backend .env File
```bash
# MongoDB
MONGODB_URI=your_mongodb_connection_string

# JWT
JWT_SECRET=your_secure_jwt_secret

# AWS Configuration
AWS_ACCESS_KEY_ID=your_key_id
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=my-zip2extract-uploads

# Fallback Storage (if S3 unavailable)
UPLOAD_PATH=./uploads

# Server
NODE_ENV=production
PORT=5000

# Optional: Anthropic API
ANTHROPIC_API_KEY=your_key

# Optional: Razorpay
RAZORPAY_KEY_ID=your_key
RAZORPAY_KEY_SECRET=your_secret

# Optional: Email Service
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email
EMAIL_PASSWORD=your_password
```

- [ ] All required variables set
- [ ] Sensitive values not committed to git
- [ ] `.env` added to `.gitignore`
- [ ] `.env.example` has placeholders only

### Frontend Environment (if needed)
```bash
# .env.local or .env.production
REACT_APP_API_URL=https://api.yourapp.com
REACT_APP_MAX_UPLOAD_SIZE=2147483648  # 2GB in bytes
```

- [ ] Frontend API URL points to backend
- [ ] Upload size limit configured appropriately
- [ ] No sensitive keys in frontend env

---

## Local Testing

### Backend Testing
```bash
# Terminal 1: Start backend
cd backend
npm install
npm run dev

# Expected:
# ✅ Connected to MongoDB
# ✅ Server running on port 5000
```

- [ ] Backend starts without errors
- [ ] MongoDB connection successful
- [ ] All routes registered
- [ ] No missing dependencies

### Route Testing
```bash
# Test without authentication (should fail gracefully)
curl -X POST http://localhost:5000/api/upload

# Expected: 401 Unauthorized or 403 Forbidden
```

- [ ] Upload route accessible
- [ ] Authentication middleware working
- [ ] CORS headers present

### File Upload Test
```bash
# Create test ZIP
mkdir test_files
echo "test content" > test_files/test.txt
cd test_files && zip -r ../test.zip . && cd ..

# Upload (with token)
curl -X POST http://localhost:5000/api/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test.zip"

# Expected:
# {
#   "uploadId": "...",
#   "status": "processing"
# }
```

- [ ] Upload endpoint returns correct response
- [ ] File received by backend
- [ ] Database record created

### Status Polling Test
```bash
# Check upload status
curl http://localhost:5000/api/upload/status/UPLOAD_ID \
  -H "Authorization: Bearer YOUR_TOKEN"

# Expected:
# {
#   "uploadId": "...",
#   "status": "completed",
#   "result": {...}
# }
```

- [ ] Status endpoint working
- [ ] Status updates as expected
- [ ] Response time < 100ms

### Frontend Testing
```bash
# Terminal 2: Start frontend
cd frontend
npm install
npm start

# Expected: 
# ✅ Listening on port 3000
```

- [ ] Frontend starts
- [ ] Can navigate to Dashboard
- [ ] Upload button present
- [ ] Upload succeeds
- [ ] Status polling works
- [ ] Redirect to editor successful

---

## Database Preparedness

### MongoDB
- [ ] MongoDB instance running
- [ ] Database selected/created
- [ ] User collection exists
- [ ] Project collection exists
- [ ] Indexes created for queries
- [ ] Backup configured
- [ ] Monitoring enabled

### Data Integrity
```javascript
// Check User schema has uploads array
db.users.findOne()
// Should have: { uploads: [...] }

// Check Project collection exists
db.projects.findOne()
// Should return structure with fileTree
```

- [ ] User schema includes upload history
- [ ] Project records can be queried by owner
- [ ] File tree structure properly stored

---

## Production Deployment

### Server Setup (for 5000+ requests/day)

#### Option A: Single Server (Small Scale)
```bash
# Install PM2 for process management
npm install -g pm2

# Create ecosystem.config.js
module.exports = {
  apps: [{
    name: 'zip2extract-backend',
    script: './server.js',
    instances: 4,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production'
    }
  }]
}

# Start app
pm2 start ecosystem.config.js

# Auto-restart on reboot
pm2 startup
pm2 save
```

- [ ] PM2 installed
- [ ] Process manager configured
- [ ] Auto-restart enabled

#### Option B: Containerized (Recommended)
```bash
# Build Docker image
docker build -t zip2extract-backend:latest backend/

# Run container
docker run \
  -e AWS_ACCESS_KEY_ID="..." \
  -e AWS_SECRET_ACCESS_KEY="..." \
  -e MONGODB_URI="..." \
  -p 5000:5000 \
  zip2extract-backend:latest
```

- [ ] Dockerfile exists and tested
- [ ] Image builds successfully
- [ ] Container starts without errors
- [ ] Environment variables passed correctly

#### Option C: Serverless (Highest Scale)
- [ ] AWS Lambda compatible
- [ ] Function handler configured
- [ ] API Gateway configured
- [ ] Timeout set to 30+ minutes

### DNS & SSL
- [ ] Domain registered
- [ ] DNS A record points to server
- [ ] SSL certificate obtained (Let's Encrypt)
- [ ] HTTPS enforced
- [ ] Certificate auto-renewal configured

### Domain Configuration
```bash
# Point your domain to API server
api.yourdomain.com → your.server.ip

# In frontend .env
REACT_APP_API_URL=https://api.yourdomain.com
```

- [ ] API domain accessible
- [ ] Frontend can reach backend
- [ ] HTTPS working
- [ ] Mixed content warnings absent

### Reverse Proxy (Nginx/Apache)
```nginx
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

- [ ] Reverse proxy configured
- [ ] SSL certificates installed
- [ ] Proxy passes headers correctly
- [ ] Rate limiting configured

---

## Monitoring & Alerts

### Logging Setup
```bash
# Backend logs
tail -f backend/logs/app.log

# Check for errors
grep -i error backend/logs/app.log | tail -20
```

- [ ] Log files are being written
- [ ] Log rotation configured
- [ ] Logs include timestamps
- [ ] Error logging working

### CloudWatch (AWS Monitoring)
- [ ] CloudWatch agent installed on server
- [ ] CPU monitoring enabled
- [ ] Disk space monitoring enabled
- [ ] Memory monitoring enabled
- [ ] S3 metrics viewing
- [ ] Alarms configured for thresholds

### Application Monitoring
```javascript
// Add to backend server startup
console.log(`[${new Date().toISOString()}] Server started on port ${PORT}`);
console.log(`[${new Date().toISOString()}] Environment: ${NODE_ENV}`);
console.log(`[${new Date().toISOString()}] AWS S3 Bucket: ${AWS_S3_BUCKET || 'Local fallback'}`);
```

- [ ] Startup messages logged
- [ ] Error stack traces saved
- [ ] Request logging enabled (Morgan)
- [ ] Performance metrics collected

### Health Check Endpoint
```bash
# Create health check route
GET /health

# Returns:
# {
#   "status": "OK",
#   "timestamp": "2024-01-15T10:30:00Z",
#   "uptime": 3600,
#   "database": "connected",
#   "s3": "connected"
# }
```

- [ ] Health check endpoint implemented
- [ ] Can be called every 30 seconds
- [ ] Reports system status

### Alerting Rules
- [ ] Alert if backend down > 2 minutes
- [ ] Alert if error rate > 1%
- [ ] Alert if response time > 500ms
- [ ] Alert if disk usage > 80%
- [ ] Alert if CPU > 80%
- [ ] Alert if S3 uploads failing

---

## Performance Optimization

### Backend Optimization
- [ ] Gzip compression enabled
- [ ] Database query optimization (add indexes)
- [ ] Connection pooling configured
- [ ] Cache headers set correctly
- [ ] CDN configured for static files

### Frontend Optimization
- [ ] Code splitting configured
- [ ] Lazy loading enabled
- [ ] Assets compressed
- [ ] Images optimized
- [ ] Service worker configured

### S3 Optimization
- [ ] CloudFront CDN enabled
- [ ] Cache-Control headers set
- [ ] Lifecycle policies for old uploads
- [ ] Multi-part upload enabled for large files

---

## Security Audit

### Secrets Management
- [ ] No secrets in git repository
- [ ] `.env` file in `.gitignore`
- [ ] Secrets stored in environment variables
- [ ] AWS credentials rotated regularly
- [ ] No credentials logged

### HTTPS/TLS
- [ ] All traffic over HTTPS
- [ ] SSL certificate valid
- [ ] TLS 1.2+ enabled
- [ ] HSTS header configured

### API Security
- [ ] Authentication required on all endpoints
- [ ] Rate limiting enabled
- [ ] CORS configured for allowed origins
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention (using Mongoose)
- [ ] XSS protection headers set
- [ ] CSRF tokens where needed

### Database Security
- [ ] MongoDB authentication enabled
- [ ] User credentials strong
- [ ] Database backups encrypted
- [ ] Network restricted to app server
- [ ] Monitoring enabled

### S3 Security
- [ ] Block public access enabled
- [ ] Bucket versioning enabled
- [ ] Encryption enabled
- [ ] Access logging enabled
- [ ] MFA delete disabled (unless needed)
- [ ] Bucket policy least privilege

---

## Backup & Disaster Recovery

### Database Backups
```bash
# Daily backup to S3
mongodump --uri="mongodb://user:pass@host/db" --out=/backups/db_$(date +%Y%m%d)
aws s3 sync /backups s3://my-backups/
```

- [ ] Daily backups scheduled
- [ ] Backups verified restorable
- [ ] Backup retention policy set (30 days minimum)
- [ ] Backup location different from production

### S3 Backups
- [ ] Cross-region replication enabled
- [ ] Lifecycle policies for old files
- [ ] Versioning enabled
- [ ] MFA delete option reviewed

### Disaster Recovery Plan
- [ ] RTO (Recovery Time Objective) defined: ≤ 1 hour
- [ ] RPO (Recovery Point Objective) defined: ≤ 1 day
- [ ] Failover procedure documented
- [ ] Team trained on recovery
- [ ] Test restore annually

---

## Go-Live Checklist

### Final Verification
- [ ] All code reviewed and tested
- [ ] No console errors in browser
- [ ] No errors in backend logs
- [ ] Database connectivity verified
- [ ] S3 connectivity verified
- [ ] Email notifications working (if applicable)
- [ ] Payment processing working (if applicable)

### Pre-Launch Communication
- [ ] Team notified of go-live
- [ ] On-call rotation established
- [ ] Status page created
- [ ] User documentation ready
- [ ] Support process defined

### Launch Execution
- [ ] Backup database before launch
- [ ] Start new backend version
- [ ] Monitor logs closely (first 10 minutes)
- [ ] Monitor error rates (target: < 0.1%)
- [ ] Monitor response times (target: < 200ms)
- [ ] Monitor S3 uploads (target: 100% success)
- [ ] Test full user flow from dashboard to editor

### Post-Launch
- [ ] Monitor for 24 hours
- [ ] Check for error spikes
- [ ] Verify backups working
- [ ] Analyze CloudWatch metrics
- [ ] Review user feedback

---

## Ongoing Maintenance

### Daily Tasks
- [ ] Check error logs
- [ ] Monitor S3 costs
- [ ] Verify backups completed
- [ ] Check health endpoints

### Weekly Tasks
- [ ] Review performance metrics
- [ ] Check for security patches
- [ ] Update dependencies
- [ ] Review error trends

### Monthly Tasks
- [ ] Full security audit
- [ ] Performance optimization review
- [ ] Backup restoration test
- [ ] Capacity planning review
- [ ] Cost analysis

### Quarterly Tasks
- [ ] Major version updates
- [ ] Architecture review
- [ ] Disaster recovery drill
- [ ] Security penetration test

---

## Cost Monitoring

```
Monthly Budget:
- AWS S3:     $0.23 (storage) + $0.08 (API calls) = $0.31
- MongoDB:    $0 (under free tier) / $57+ (Atlas M10+)
- Compute:    $5-50 (EC2 or App Platform)
- Bandwidth:  $0-10 (S3 transfer)
- SSL:        $0 (Let's Encrypt)

Total: $5-120/month

Cost Saving Tips:
1. Use S3 Glacier for backups (cheaper storage)
2. Enable CloudFront for CDN caching
3. Set S3 lifecycle policies
4. Use reserved instances for compute
5. Monitor and delete unused projects
```

- [ ] Budget planned
- [ ] Billing alerts set
- [ ] Cost monitoring active
- [ ] Optimization reviewed monthly

---

## Rollback Plan

If critical issues occur:

```bash
# Step 1: Revert to previous version
git checkout main
git reset --hard HEAD~1

# Step 2: Rebuild Docker image
docker build -t zip2extract-backend:rollback .

# Step 3: Stop current container
docker stop <container_id>

# Step 4: Run rollback version
docker run ... zip2extract-backend:rollback

# Step 5: Monitor logs
docker logs -f <container_id>

# Step 6: Restore database if needed
mongorestore /backups/db_YYYYMMDD
```

- [ ] Previous version tagged in git
- [ ] Rollback procedure documented
- [ ] Team trained on rollback
- [ ] Automatic rollback trigger defined (if possible)

---

## Success Criteria

✅ System is live when:
- [ ] 100+ successful uploads processed
- [ ] 0 unhandled errors in production
- [ ] Average response time < 200ms
- [ ] S3 integration working reliably
- [ ] Background processing completing successfully
- [ ] User feedback positive
- [ ] No critical security vulnerabilities found
- [ ] Backups verified and restorable
- [ ] Monitoring and alerting active
- [ ] Team confident with operations

---

**You're production-ready! Launch with confidence! 🚀**
