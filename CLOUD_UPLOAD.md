# ☁️ Cloud ZIP Upload System (AWS S3 + Background Processing)

A production-grade asynchronous ZIP file upload system using AWS S3, MongoDB, and background job processing.

---

## 🎯 Features

- ✅ **Cloud Storage**: Upload ZIPs directly to AWS S3
- ✅ **Async Processing**: Extract files in background without blocking
- ✅ **Status Polling**: Real-time progress updates on frontend
- ✅ **Automatic Fallback**: Uses local filesystem if S3 not configured
- ✅ **Error Handling**: Graceful fallback and retry logic
- ✅ **Scalable**: Works with or without Redis/BullMQ queue
- ✅ **Production-Ready**: Comprehensive logging and monitoring

---

## 🏗️ Architecture

### Upload Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 1. FRONTEND: User uploads ZIP file                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. BACKEND: Receives file, uploads to S3                    │
│    - multer-s3 handles upload automatically                 │
│    - Returns uploadId immediately (202 Accepted)            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. DATABASE: Create upload record with "processing" status  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. BACKGROUND: Start async ZIP extraction (non-blocking)    │
│    - Download from S3                                       │
│    - Extract ZIP                                            │
│    - Build file tree                                        │
│    - Update DB status to "completed"                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. FRONTEND: Poll /upload/status/:id every 3 seconds        │
│    - When status = "completed", navigate to viewer          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Installation

### 1. Install Dependencies

```bash
npm install aws-sdk multer-s3

# Optional: For queue-based processing
npm install bull ioredis
```

### 2. Configure AWS

See `AWS_SETUP.md` for detailed AWS setup instructions.

### 3. Set Environment Variables

```bash
# .env
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=my-bucket

# Optional Redis (for BullMQ)
REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## 📋 API Endpoints

### POST /api/upload
Upload ZIP file to S3 (async)

**Request:**
```bash
curl -X POST http://localhost:5000/api/upload \
  -H "Authorization: Bearer {token}" \
  -F "file=@myfile.zip"
```

**Response (202 Accepted):**
```json
{
  "success": true,
  "message": "Upload started. Processing in background...",
  "uploadId": "507f1f77bcf86cd799439011",
  "status": "processing"
}
```

### GET /api/upload/status/:uploadId
Check upload processing status

**Request:**
```bash
curl http://localhost:5000/api/upload/status/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer {token}"
```

**Response:**
```json
{
  "success": true,
  "uploadId": "507f1f77bcf86cd799439011",
  "status": "completed",
  "result": {
    "projectId": "507f1f77bcf86cd799439012",
    "totalFiles": 45,
    "totalSize": 1048576,
    "completedAt": "2026-04-07T10:30:00.000Z"
  }
}
```

### GET /api/uploads
Get upload history

**Request:**
```bash
curl "http://localhost:5000/api/uploads?limit=20&page=1" \
  -H "Authorization: Bearer {token}"
```

**Response:**
```json
{
  "success": true,
  "uploads": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "filename": "uploads/user123/abc-123.zip",
      "originalFilename": "project.zip",
      "status": "completed",
      "result": {...},
      "createdAt": "2026-04-07T10:30:00.000Z"
    }
  ],
  "total": 12,
  "page": 1,
  "limit": 20
}
```

### DELETE /api/uploads/:uploadId
Delete upload record

**Request:**
```bash
curl -X DELETE http://localhost:5000/api/uploads/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer {token}"
```

---

## 💻 Frontend Implementation

### Basic Usage

```jsx
const handleUpload = async (file) => {
  try {
    // 1. Upload to S3
    const uploadRes = await api.post('/upload', formData);
    const uploadId = uploadRes.data.uploadId;

    // 2. Poll status every 3 seconds
    const projectId = await pollUploadStatus(uploadId);

    // 3. Navigate to viewer
    navigate(`/editor/${projectId}`);
  } catch (err) {
    toast.error(err.message);
  }
};

const pollUploadStatus = async (uploadId) => {
  return new Promise((resolve, reject) => {
    const poll = async () => {
      const res = await api.get(`/upload/status/${uploadId}`);
      
      if (res.data.status === 'completed') {
        resolve(res.data.result.projectId);
      } else if (res.data.status === 'failed') {
        reject(new Error(res.data.error));
      } else {
        setTimeout(poll, 3000);
      }
    };
    poll();
  });
};
```

---

## ⚙️ Backend Implementation

### Processing Flow (Inline)

```javascript
// uploadController.js
exports.uploadZip = async (req, res, next) => {
  // 1. File uploaded to S3 by multer-s3
  
  // 2. Save upload record
  const uploadRecord = { status: 'processing', ... };
  await User.findByIdAndUpdate(user._id, { $push: { uploads: uploadRecord } });
  
  // 3. Return immediately
  res.status(202).json({ uploadId, status: 'processing' });
  
  // 4. Process in background (non-blocking)
  setImmediate(async () => {
    await processZipFile(uploadRecord);
  });
};
```

### Processing Flow (With BullMQ Queue - Optional)

```javascript
// Enable queue-based processing for higher load
const { queueZipForProcessing } = require('./services/zipQueue');

exports.uploadZip = async (req, res, next) => {
  const uploadRecord = { status: 'processing', ... };
  await User.findByIdAndUpdate(user._id, { $push: { uploads: uploadRecord } });
  
  res.status(202).json({ uploadId, status: 'processing' });
  
  // Queue the job instead of direct processing
  await queueZipForProcessing(uploadRecord);
};
```

---

## 🔧 Configuration Options

### Using S3 (Cloud)
```env
AWS_S3_BUCKET=my-bucket
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx
```

### Using Local Filesystem (Development)
```env
# Don't set AWS_S3_BUCKET
UPLOAD_PATH=./uploads
```

### Using BullMQ Queue (Optional)
```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=xxx
```

---

## 📊 Database Schema

```javascript
// User Schema
{
  uploads: [
    {
      _id: ObjectId,
      filename: String,        // S3 key or local path
      originalFilename: String, // Original file name
      fileUrl: String,         // S3 URL or local URL
      status: String,          // 'processing' | 'completed' | 'failed'
      result: {
        projectId: ObjectId,
        totalFiles: Number,
        totalSize: Number,
        completedAt: Date
      },
      error: String,           // Error message if failed
      createdAt: Date
    }
  ]
}
```

---

## 🛡️ Security

### Best Practices

1. **Credentials**: Store AWS keys in `.env` (never commit)
2. **IAM Policies**: Use least privilege S3 bucket access
3. **CORS**: Configure bucket CORS for your domain only
4. **Encryption**: Enable S3 encryption at rest
5. **Versioning**: Enable to protect against accidental deletion
6. **Access Logging**: Enable to audit all S3 access
7. **Pre-signed URLs**: Use for secure file download links

---

## 📈 Performance Tuning

### Large Files

```javascript
// Increase limits if needed
app.use(express.json({ limit: '50mb' }));
```

### Worker Optimization

```javascript
// Inline processing (default, simple)
setImmediate(async () => processZipFile());

// Queue-based (recommended for scale)
// Install Redis + use BullMQ
await queueZipForProcessing();
```

### Monitoring

```javascript
// Watch queue stats
const stats = await getQueueStats();
console.log(`Active: ${stats.active}, Waiting: ${stats.waiting}`);
```

---

## 🧪 Testing

### Upload File

```bash
curl -X POST http://localhost:5000/api/upload \
  -H "Authorization: Bearer test-token" \
  -F "file=@test.zip"
```

### Poll Status

```bash
curl http://localhost:5000/api/upload/status/UPLOAD_ID \
  -H "Authorization: Bearer test-token"
```

### Get History

```bash
curl http://localhost:5000/api/uploads \
  -H "Authorization: Bearer test-token"
```

---

## 🐛 Troubleshooting

### "Access Denied" when uploading to S3

- Verify IAM credentials
- Check S3 bucket policy
- Ensure IAM user has `s3:PutObject` permission

### Upload status shows "processing" forever

- Check background job logs
- Verify S3 file exists
- Monitor Redis (if using BullMQ)

### Large files timeout

- Increase API timeout
- Use larger instance for processing
- Implement chunked uploads

---

## 📚 Files Reference

| File | Purpose |
|------|---------|
| `config/aws.js` | AWS S3 configuration |
| `middleware/uploadMiddleware.js` | multer-s3 setup |
| `controllers/uploadController.js` | Upload API endpoints |
| `services/zipProcessor.js` | Background ZIP processing |
| `services/zipQueue.js` | Optional BullMQ queue |
| `routes/upload.js` | Upload API routes |
| `AWS_SETUP.md` | AWS configuration guide |

---

## 🚀 Production Deployment

1. Set AWS credentials as environment variables
2. Create S3 bucket with versioning enabled
3. Configure bucket encryption
4. Set up CloudFront CDN (optional)
5. Enable CloudWatch monitoring
6. Set up billing alerts
7. Test with real-world file sizes
8. Monitor logs and metrics

---

## 📞 Support

For issues or questions:
1. Check `AWS_SETUP.md`
2. Review application logs
3. Verify AWS IAM permissions
4. Check S3 bucket configuration
5. Monitor Redis (if using BullMQ)

---

Licensed under MIT
