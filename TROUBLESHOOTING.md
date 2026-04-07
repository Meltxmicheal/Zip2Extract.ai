# 🆘 Troubleshooting Guide

## Quick Diagnosis

**System Status Check:**
```bash
# Check backend running
curl http://localhost:5000/api/ping

# Check MongoDB
mongo --eval "db.adminCommand('ping')"

# Check S3 credentials
aws s3 ls --profile default

# Check logs
tail -f backend/logs/app.log
```

---

## Common Issues & Solutions

### 1️⃣ "Cannot Find Module 'aws-sdk'"

**Symptom:**
```
Error: Cannot find module 'aws-sdk'
```

**Cause:**
Missing AWS SDK dependency.

**Solutions:**
```bash
# Install AWS SDK
cd backend
npm install aws-sdk

# Verify installation
npm list aws-sdk

# Check it's imported correctly
grep -r "require.*aws-sdk" backend/
```

**Prevention:**
- Always run `npm install` after pulling code
- Keep `package.json` updated

---

### 2️⃣ "All Configured Strategies Failed to Authenticate"

**Symptom:**
```
Error: Could not load the default credentials
All configured strategies failed to authenticate
```

**Cause:**
AWS credentials not found or invalid.

**Solutions:**
```bash
# Check .env file exists
ls -la backend/.env

# Verify credentials
echo $AWS_ACCESS_KEY_ID
echo $AWS_SECRET_ACCESS_KEY

# Check .env format
cat backend/.env | grep AWS_
```

**Step-by-step Fix:**
1. Create `backend/.env` file
2. Add these lines:
```bash
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
```
3. Restart backend: `npm run dev`

**Verification:**
```bash
# Ensure backend loads credentials
npm run dev 2>&1 | grep -i "AWS\|credentials"
```

---

### 3️⃣ "The Specified Bucket Does Not Exist"

**Symptom:**
```
Error: The specified bucket does not exist
```

**Cause:**
- Bucket name typo
- Bucket deleted
- Wrong region

**Solutions:**
```bash
# List your buckets
aws s3 ls

# Verify bucket name matches .env
echo $AWS_S3_BUCKET

# Check bucket region
aws s3api get-bucket-location --bucket my-bucket

# Create bucket if missing
aws s3 mb s3://my-zip2extract-uploads --region us-east-1
```

**Verification:**
```bash
# Upload test file to verify access
echo "test" > test.txt
aws s3 cp test.txt s3://my-bucket/test.txt
rm test.txt
```

---

### 4️⃣ "Access Denied to S3 Bucket"

**Symptom:**
```
Error: Access Denied
All access points are being blocked
```

**Cause:**
IAM user doesn't have S3 permissions.

**Solutions:**

**Add Policy to IAM User:**
1. Go to AWS Console → IAM → Users
2. Select your user
3. Click "Add inline policy" → Create policy
4. Use this policy:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::my-bucket",
        "arn:aws:s3:::my-bucket/*"
      ]
    }
  ]
}
```
5. Replace "my-bucket" with your actual bucket name
6. Save and retry

**Verify Permissions:**
```bash
# Test write to S3
aws s3 cp test.txt s3://my-bucket/test.txt

# Test read from S3  
aws s3 cp s3://my-bucket/test.txt ./

# Test delete from S3
aws s3 rm s3://my-bucket/test.txt
```

---

### 5️⃣ Upload Fails Immediately (No S3 Error)

**Symptom:**
- Upload button shows loading
- No progress
- Fails after 3-5 seconds
- No error message

**Cause:**
- File size exceeds limit
- CORS not configured
- Backend not running
- Database not connected

**Solutions:**

**Check Backend:**
```bash
# Verify backend running
curl http://localhost:5000/ping

# Check backend logs
npm run dev 2>&1 | grep -i "error\|warning"

# Verify MongoDB
mongo --eval "db.adminCommand('ping')"
```

**Check File Size:**
```bash
# Check max upload size in controller
grep -i "limits" backend/middleware/uploadMiddleware.js

# File size limit is typically 2GB
# Check your file isn't corrupted
ls -lh your-file.zip
```

**Check CORS (if frontend different domain):**
```bash
# View current CORS config
aws s3api get-bucket-cors --bucket my-bucket

# Set CORS if missing
cat > cors.json << EOF
{
  "CORSRules": [
    {
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["GET", "HEAD", "PUT", "POST", "DELETE"],
      "AllowedHeaders": ["*"],
      "MaxAgeSeconds": 3000
    }
  ]
}
EOF

aws s3api put-bucket-cors --bucket my-bucket --cors-configuration file://cors.json
```

**Check Network:**
```bash
# Ensure frontend can reach backend
curl -i http://localhost:5000/api/ping

# Check with authentication
curl -i -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:5000/api/upload
```

---

### 6️⃣ Upload Succeeds but Processing Never Completes

**Symptom:**
- Frontend shows upload successful
- File is in S3
- Status polling never shows "completed"
- Stays on "processing" forever

**Cause:**
- Background processing not running
- Error during ZIP extraction
- Database update failing
- Network issue

**Solutions:**

**Check Backend Logs:**
```bash
# Monitor logs while uploading
npm run dev 2>&1 | tee -a upload.log

# Look for:
# - "Starting ZIP processing"
# - "ZIP extracted"
# - "Project created"
# - "Error:" messages

# Search for errors
grep -i "error\|fail" upload.log
```

**Check Database:**
```bash
# Query upload status
mongo
> db.users.findOne({_id: ObjectId("USER_ID")})
> db.users.findOne({}, {uploads: {$slice: -1}})

# Should show:
# { uploads: [{ status: "completed", result: { projectId: "..." } }] }
```

**Check S3 File:**
```bash
# Verify file exists in S3
aws s3 ls s3://my-bucket/uploads/

# Verify file is accessible
aws s3 cp s3://my-bucket/your-file.zip ./test.zip

# Check file size
ls -lh test.zip
```

**Restart Background Processing:**
1. Stop backend: Ctrl+C
2. Clear temp uploads: `rm -rf backend/uploads/temp/*`
3. Restart: `npm run dev`
4. Try upload again

---

### 7️⃣ "MongoDB Connection Failed"

**Symptom:**
```
Error: connect ECONNREFUSED 127.0.0.1:27017
MongooseError: Cannot connect to MongoDB
```

**Cause:**
- MongoDB not running
- Wrong connection string
- Network issues
- Wrong credentials

**Solutions:**

**Check MongoDB Running:**
```bash
# macOS
brew services list | grep mongo

# Linux
systemctl status mongod

# Windows
Get-Service MongoDB

# Start if stopped
mongod
```

**Check Connection String:**
```bash
# Check .env
cat backend/.env | grep MONGODB

# Should look like:
# mongodb://localhost:27017/zipextract
# or
# mongodb+srv://user:pass@host/database

# Connect manually to test
mongo "your_connection_string"
```

**Test Connection:**
```bash
# Try connecting with mongo CLI
mongo --eval "db.adminCommand('ping')"

# Expected: { ok: 1 }
```

**Fix Network Issues:**
```bash
# Check port 27017 is open
netstat -an | grep 27017

# Firewall rule
sudo ufw allow 27017/tcp
```

---

### 8️⃣ "File Corrupted After Download"

**Symptom:**
- Upload succeeds
- Processing shows "completed"
- View editor shows error
- File tree is incomplete

**Cause:**
- Incomplete S3 download
- ZIP extraction partial
- File tree not fully built

**Solutions:**

```bash
# Check S3 file integrity
aws s3api head-object --bucket my-bucket --key your-file.zip

# Should show ContentLength and ETag

# Check local extracted files
ls -la backend/uploads/{userId}/{uuid}

# Verify ZIP is valid
unzip -t your-file.zip

# Check database project record
mongo
> db.projects.findOne({_id: ObjectId("PROJECT_ID")})
> db.projects.findOne({_id: ObjectId("PROJECT_ID")}).fileTree
```

**Retry Processing:**
1. Delete broken project: `db.projects.deleteOne({_id: ObjectId("...")})`
2. Update upload status: `db.users.updateOne({..}, {$set: {"uploads.0.status": "processing"}})`
3. Restart backend
4. Check logs for re-processing

---

### 9️⃣ "Status Polling Returns 401/403 Error"

**Symptom:**
- Upload succeeds (returns uploadId)
- Polling fails with 401 Unauthorized
- Can't view upload history

**Cause:**
- Authentication token expired
- Token not sent with polling request
- Token invalid

**Solutions:**

**Check Frontend Code:**
```javascript
// In DashboardPage.jsx, verify polling has token:
const response = await axios.get(
  `/api/upload/status/${uploadId}`,
  {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`
    }
  }
);

// If not there, add it!
```

**Check Token:**
```javascript
// In browser console:
localStorage.getItem('token')

// Should return: eyJhbGc...

// Check token validity:
// https://jwt.io/ → Paste token and verify
```

**Refresh Token:**
```javascript
// Force re-login to get new token
localStorage.removeItem('token');
// Navigate to login
window.location.href = '/login';
```

---

### 🔟 "CORS Error: No 'Access-Control-Allow-Origin' Header"

**Symptom:**
```
Access to XMLHttpRequest blocked by CORS policy
The value of the 'Access-Control-Allow-Origin' header in the response 
must not be the wildcard character '*'
```

**Cause:**
- S3 CORS misconfigured
- Frontend sending requests from different domain
- preflight request being blocked

**Solutions:**

**Configure S3 CORS:**
```bash
# Create CORS configuration
cat > cors.json << 'EOF'
{
  "CORSRules": [
    {
      "AllowedOrigins": [
        "http://localhost:3000",
        "https://yourdomain.com"
      ],
      "AllowedMethods": [
        "GET",
        "HEAD",
        "PUT",
        "POST",
        "DELETE"
      ],
      "AllowedHeaders": [
        "*"
      ],
      "ExposeHeaders": [
        "ETag",
        "x-amz-version-id"
      ],
      "MaxAgeSeconds": 3000
    }
  ]
}
EOF

# Apply to bucket
aws s3api put-bucket-cors --bucket my-bucket --cors-configuration file://cors.json

# Verify
aws s3api get-bucket-cors --bucket my-bucket
```

**Backend CORS Header:**
```bash
# Ensure backend also sets CORS
grep -r "cors" backend/server.js

# Should have:
const cors = require('cors');
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://yourdomain.com'
  ],
  credentials: true
}));
```

---

## 🔍 Debug Mode

**Enable Detailed Logging:**

Add to `backend/server.js`:
```javascript
if (process.env.DEBUG) {
  require('dotenv').config();
  console.log('=== DEBUG MODE ===');
  console.log('AWS_S3_BUCKET:', process.env.AWS_S3_BUCKET);
  console.log('MONGODB_URI:', process.env.MONGODB_URI?.substring(0, 50) + '...');
  console.log('NODE_ENV:', process.env.NODE_ENV);
}
```

Run with:
```bash
DEBUG=true npm run dev
```

---

## 📊 Log Analysis

**Common Error Patterns:**

```bash
# Search for all errors
grep -i "error" backend.log | head -20

# Find S3-specific errors
grep -i "s3\|bucket" backend.log

# Find MongoDB errors
grep -i "mongo\|database" backend.log

# Find auth errors
grep -i "unauthorized\|forbidden\|401\|403" backend.log

# Find timeout errors
grep -i "timeout\|econnrefused" backend.log

# Show timeline of events
tail -100 backend.log | grep -E "Starting|completed|Error"
```

---

## 🆘 When All Else Fails

**Nuclear Options (Last Resort):**

```bash
# 1. Clear all temporary files
rm -rf backend/uploads/temp/*
rm -rf backend/logs/*.log

# 2. Restart everything
npm run dev &
mongo &

# 3. Clear browser cache
localStorage.clear()
sessionStorage.clear()

# 4. Fresh database (WARNING: Deletes all data!)
mongo
> show dbs
> use zipextract
> db.dropDatabase()
> exit

# 5. Rebuild node modules
rm -rf backend/node_modules package-lock.json
npm install

# 6. Full restart
lsof -i :5000 | awk 'NR!=1 {print $2}' | xargs kill -9
npm run dev
```

**Contact Support If:**
- Issue persists after all troubleshooting
- Multiple users affected
- Data loss or security concern
- Error appears in AWS CloudWatch
- Database corruption suspected

---

## 📞 Support Resources

| Resource | Link |
|----------|------|
| AWS S3 Docs | https://docs.aws.amazon.com/s3/ |
| MongoDB Docs | https://docs.mongodb.com/ |
| Node.js Docs | https://nodejs.org/docs/ |
| Express Docs | https://expressjs.com/ |
| React Docs | https://react.dev/ |
| AWS Support | https://console.aws.amazon.com/support/ |
| MongoDB Support | https://support.mongodb.com/ |

---

**Still stuck? Check the following files:**
- [ARCHITECTURE.md](ARCHITECTURE.md) - System design
- [CLOUD_UPLOAD.md](CLOUD_UPLOAD.md) - Upload system details
- [AWS_SETUP.md](AWS_SETUP.md) - AWS configuration
- Code comments in relevant files

**Last Resort:**
All code is well-commented. Review the specific error location in code comments!
