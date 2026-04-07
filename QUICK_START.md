# 🚀 Quick Start Guide - Cloud Upload System

## ⏱️ 5-Minute Setup

Your cloud upload system is **fully implemented** and ready to use. Follow these quick steps:

---

## Step 1: Install Dependencies (1 min)

```bash
cd backend
npm install aws-sdk multer-s3
```

Optional (for queue-based processing):
```bash
npm install bull ioredis
```

---

## Step 2: Configure AWS (2-3 min)

### Option A: Quick Setup with Free Tier
1. Go to [AWS Console](https://console.aws.amazon.com)
2. Create S3 bucket: `my-zip2extract-uploads`
3. Create IAM user with S3 access
4. Copy credentials

### Option B: Detailed Guide
See `AWS_SETUP.md` for step-by-step instructions

---

## Step 3: Set Environment Variables (1 min)

Create/update `.env` in `backend/` folder:

```bash
# AWS Configuration
AWS_ACCESS_KEY_ID=your_access_key_here
AWS_SECRET_ACCESS_KEY=your_secret_key_here
AWS_REGION=us-east-1
AWS_S3_BUCKET=my-zip2extract-uploads

# Fallback (optional - local storage)
UPLOAD_PATH=./uploads
```

---

## Step 4: Start Backend (1 min)

```bash
cd backend
npm run dev
```

**Expected output:**
```
✅ Connected to MongoDB
✅ Server running on port 5000
```

---

## Test It! 🧪

### Via Frontend UI
1. Open http://localhost:3000
2. Click "Dashboard"
3. Upload a ZIP file
4. Watch the processing happen in real-time
5. View extracted files

### Via curl (Terminal)
```bash
# Upload
curl -X POST http://localhost:5000/api/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test.zip"

# Check Status
curl http://localhost:5000/api/upload/status/UPLOAD_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📊 What's Happening Under the Hood

```
1. You upload ZIP
   ↓
2. File goes to AWS S3 (or local if S3 unavailable)
   ↓
3. Backend returns immediately with upload ID
   ↓
4. Frontend polls status every 3 seconds
   ↓
5. Backend extracts ZIP in background
   ↓
6. When done, frontend navigates to editor
   ↓
7. All files ready to view! 🎉
```

---

## 📁 File Locations

| File | Purpose |
|------|---------|
| [backend/config/aws.js](backend/config/aws.js) | AWS S3 configuration |
| [backend/middleware/uploadMiddleware.js](backend/middleware/uploadMiddleware.js) | File upload setup |
| [backend/controllers/uploadController.js](backend/controllers/uploadController.js) | Upload API endpoints |
| [backend/services/zipProcessor.js](backend/services/zipProcessor.js) | Extract & process ZIPs |
| [backend/routes/upload.js](backend/routes/upload.js) | API routes |
| [AWS_SETUP.md](AWS_SETUP.md) | Detailed AWS guide |
| [CLOUD_UPLOAD.md](CLOUD_UPLOAD.md) | System architecture |

---

## 🎯 API Endpoints

Your system exposes these endpoints:

```
POST   /api/upload              → Upload new ZIP
GET    /api/upload/status/:id   → Check processing status
GET    /api/uploads             → View upload history
DELETE /api/uploads/:id         → Delete upload
```

All require authentication token.

---

## ✅ Quick Checklist

- [ ] AWS account created
- [ ] S3 bucket created
- [ ] IAM user with S3 permissions created
- [ ] Environment variables set in `.env`
- [ ] `npm install` completed
- [ ] Backend running (`npm run dev`)
- [ ] Test upload successful
- [ ] View extracted files in editor

---

## 🆘 Troubleshooting

### Upload fails immediately?
```bash
# Check backend logs
npm run dev

# Verify credentials
echo $AWS_ACCESS_KEY_ID
echo $AWS_S3_BUCKET
```

### Upload doesn't appear in S3?
- Check `AWS_S3_BUCKET` name is correct
- Verify bucket exists in same region
- Check IAM user has `s3:PutObject` permission

### Processing hangs?
- Check backend logs for errors
- Very large ZIPs (>1GB) might take longer
- Restart backend if stuck

### Falls back to local storage?
- Normal behavior if S3 not configured
- Check `backend/uploads/` for local files
- See `UPLOAD_PATH` in `.env`

---

## 📖 Full Documentation

For detailed info, see:
- **Setup**: [AWS_SETUP.md](AWS_SETUP.md)
- **Architecture**: [CLOUD_UPLOAD.md](CLOUD_UPLOAD.md)
- **Implementation**: [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)

---

## 💰 Cost Estimate

AWS Free Tier includes:
- **5 GB** S3 storage
- **20,000** GET requests
- **2,000** PUT requests

Perfect for testing! Even for small production use, cost is minimal (~$0.01-0.05/month).

---

## 🎉 You're All Set!

Your cloud upload system is ready. No code changes needed - everything is integrated!

**Next action:** Configure AWS credentials in `.env` and test the upload!

---

**Questions?** Check the documentation files or review the code comments.
