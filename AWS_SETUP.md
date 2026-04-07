# AWS S3 Cloud Upload Configuration
# ====================================

# AWS Credentials
# Get from: https://aws.amazon.com/console/
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1

# S3 Bucket Name
# Must be globally unique
# Create at: https://s3.console.aws.amazon.com/
AWS_S3_BUCKET=your-bucket-name

# Optional: If S3 is not configured, uploads will fall back to local filesystem
# UPLOAD_PATH defaults to ./uploads

---

# SETUP INSTRUCTIONS
# ==================

## 1. Create AWS Account & IAM User

1. Go to https://aws.amazon.com/
2. Create or sign in to your account
3. Go to IAM Console
4. Create new user with S3 access
5. Attach policy: `AmazonS3FullAccess`
6. Create access keys
7. Copy Access Key ID & Secret Access Key

## 2. Create S3 Bucket

1. Go to S3 Console
2. Click "Create bucket"
3. Choose globally unique name
4. Choose region
5. Keep default settings
6. Create bucket

## 3. Configure CORS (for browser uploads)

Bucket → Settings → CORS

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["http://localhost:3000", "your-production-domain.com"],
    "ExposeHeaders": ["ETag"]
  }
]
```

## 4. Set Bucket Lifecycle Policy (optional - auto-delete old uploads)

Bucket → Management → Lifecycle policies

- Delete objects after 90 days
- Use with upload expiry feature

## 5. .env Configuration

```
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_REGION=us-east-1
AWS_S3_BUCKET=my-app-bucket
```

## 6. Install Dependencies

```bash
npm install aws-sdk multer-s3
```

---

# ARCHITECTURE
# =============

## Upload Flow

1. Frontend sends file to /api/upload
2. Backend receives file
3. multer-s3 uploads to S3 automatically
4. Backend saves upload record with "processing" status
5. Returns upload ID immediately (202 Accepted)
6. Background job starts async ZIP extraction
7. Frontend polls /api/upload/status/:uploadId every 3 seconds
8. When status = "completed", navigate to project viewer

## Background Processing

- Downloads file from S3
- Extracts ZIP in memory or temp directory
- Builds file tree structure
- Saves to MongoDB
- Updates upload status
- Cleans up temp files

---

# SECURITY CONSIDERATIONS
# =======================

1. ✅ Store credentials in .env (never commit)
2. ✅ Use IAM policies to limit S3 bucket access
3. ✅ Enable bucket versioning for backups
4. ✅ Enable encryption at rest
5. ✅ Use pre-signed URLs for downloads (not direct public access)
6. ✅ Enable access logging
7. ✅ Set object ACL to "private"

---

# COST OPTIMIZATION
# ==================

1. Use S3 Standard for frequently accessed files
2. Use S3 Intelligent-Tiering for mixed access
3. Enable lifecycle policies to archive old files
4. Monitor costs with CloudWatch
5. Set up billing alerts

---

# TROUBLESHOOTING
# ================

## "Access Denied" Error

- Check IAM user has S3 permissions
- Verify credentials in .env
- Ensure bucket exists in correct region

## "The specified bucket does not exist"

- Check bucket name in AWS_S3_BUCKET
- Verify bucket exists
- Check region matches AWS_REGION

## Upload times out

- Check file size limits
- Verify network connectivity
- Monitor backend logs

## Files not appearing in S3

- Check bucket permissions
- Verify IAM policy
- Check multer-s3 configuration

---

# MONITORING
# ===========

Monitor in AWS Console:
- S3 → Metrics → Request metrics
- CloudWatch → Logs
- CloudTrail → API activity

Monitor in Application:
- Logger output for ZIP processing
- Upload status in database
- Error tracking

---

# PRODUCTION CHECKLIST
# ====================

- [ ] AWS credentials configured in .env
- [ ] S3 bucket created and accessible
- [ ] CORS configured for production domain
- [ ] Encryption enabled
- [ ] Versioning enabled
- [ ] Access logging enabled
- [ ] Lifecycle policies configured
- [ ] Billing alerts set up
- [ ] Error handling tested
- [ ] Monitoring configured
- [ ] Documentation updated
