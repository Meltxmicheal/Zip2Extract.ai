# Architecture Diagram - Cloud Upload System

## System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          FRONTEND (React)                            │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  DashboardPage.jsx                                           │  │
│  │  ┌────────────────────────────────────────────────────────┐  │  │
│  │  │ 1. User selects ZIP file                              │  │  │
│  │  │ 2. Click "Upload"                                     │  │  │
│  │  │ 3. File sent to POST /api/upload                      │  │  │
│  │  │ 4. Response: { uploadId, status: "processing" }       │  │  │
│  │  │ 5. Start polling pollUploadStatus(uploadId)           │  │  │
│  │  │ 6. Every 3 seconds: GET /api/upload/status/:uploadId  │  │  │
│  │  │ 7. When status="completed", navigate to /editor/:id   │  │  │
│  │  └────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                 │
                    axios POST   │
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          BACKEND (Express)                           │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  POST /api/upload                                            │  │
│  │  ┌────────────────────────────────────────────────────────┐  │  │
│  │  │ 1. Receive file from frontend                         │  │  │
│  │  │ 2. Pass to uploadMiddleware (multer)                  │  │  │
│  │  │ 3. Upload to S3 or local storage                      │  │  │
│  │  │ 4. Create DB record with status="processing"         │  │  │
│  │  │ 5. Return 202 ACCEPTED with uploadId                 │  │  │
│  │  │ 6. Trigger background: processZipFile(...)           │  │  │
│  │  │    (via setImmediate for non-blocking)               │  │  │
│  │  └────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Background Processing (setImmediate)                        │  │
│  │  ┌────────────────────────────────────────────────────────┐  │  │
│  │  │ zipProcessor.processZipFile()                         │  │  │
│  │  │                                                         │  │  │
│  │  │ 1. Download file from S3                              │  │  │
│  │  │ 2. Extract ZIP to temp folder                         │  │  │
│  │  │ 3. Build file tree (buildFileTree)                    │  │  │
│  │  │ 4. Create Project record in MongoDB                   │  │  │
│  │  │ 5. Update uploads[].status = "completed"              │  │  │
│  │  │ 6. Update uploads[].result = { projectId, ... }       │  │  │
│  │  │                                                         │  │  │
│  │  │ On error:                                              │  │  │
│  │  │ - Set status = "failed"                                │  │  │
│  │  │ - Save error message                                  │  │  │
│  │  └────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  GET /api/upload/status/:uploadId (Polling Endpoint)        │  │
│  │  ┌────────────────────────────────────────────────────────┐  │  │
│  │  │ 1. Get uploadId from request params                   │  │  │
│  │  │ 2. Find upload record in user.uploads[]               │  │  │
│  │  │ 3. Return:                                             │  │  │
│  │  │    {                                                   │  │  │
│  │  │      uploadId,                                         │  │  │
│  │  │      status,          // processing|completed|failed  │  │  │
│  │  │      result: {                                         │  │  │
│  │  │        projectId,                                     │  │  │
│  │  │        totalFiles,                                    │  │  │
│  │  │        totalSize,                                     │  │  │
│  │  │        completedAt                                    │  │  │
│  │  │      },                                                │  │  │
│  │  │      error                                             │  │  │
│  │  │    }                                                   │  │  │
│  │  │ 4. 202 response while processing                      │  │  │
│  │  │ 5. 200 response when completed/failed                │  │  │
│  │  └────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                 │
      ┌──────────────────────────┼──────────────────────────┐
      │                          │                          │
      ▼                          ▼                          ▼
┌──────────────┐        ┌──────────────┐        ┌──────────────┐
│   AWS S3     │        │  MongoDB     │        │   Local FS   │
│ (Cloud)      │        │ (Database)   │        │ (Fallback)   │
│              │        │              │        │              │
│ - Upload     │        │ - Projects   │        │ - uploads/   │
│ - Download   │        │ - Files      │        │ - temp/      │
│ - Storage    │        │ - Users      │        │ - backup     │
│              │        │ - Uploads[]  │        │              │
└──────────────┘        └──────────────┘        └──────────────┘
```

---

## Component Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                      MIDDLEWARE LAYER                          │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  uploadMiddleware.js                                            │
│  ├─ uploadToS3 (if AWS_S3_BUCKET configured)                   │
│  │  └─ Destination: s3://bucket/uploads/{userId}/{uuid}/{file} │
│  │                                                              │
│  └─ uploadLocal (fallback)                                     │
│     └─ Destination: ./uploads/{userId}/{uuid}/{file}          │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌────────────────────────────────────────────────────────────────┐
│                    CONTROLLER LAYER                            │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  uploadController.js                                            │
│  ├─ uploadZip()                                                │
│  │  ├─ Save DB record (status: processing)                     │
│  │  ├─ Trigger setImmediate(processZipFile)                    │
│  │  └─ Return 202 Accepted                                     │
│  │                                                              │
│  ├─ getUploadStatus()                                          │
│  │  └─ Query user.uploads[] by uploadId                        │
│  │                                                              │
│  ├─ getUploads()                                               │
│  │  └─ Return user's upload history with pagination            │
│  │                                                              │
│  └─ deleteUpload()                                             │
│     └─ Remove from user.uploads[]                              │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌────────────────────────────────────────────────────────────────┐
│                    SERVICE LAYER                               │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  zipProcessor.js                                                │
│  └─ processZipFile()                                           │
│     ├─ 1. Download from S3                                     │
│     ├─ 2. Extract ZIP (adm-zip)                                │
│     ├─ 3. Build file tree structure                            │
│     ├─ 4. Detect file languages                                │
│     ├─ 5. Create Project in MongoDB                            │
│     ├─ 6. Update user.uploads[].status                         │
│     └─ 7. Emit events (optional, for monitoring)               │
│                                                                 │
│  zipQueue.js (Optional for high volume)                         │
│  ├─ queueZipForProcessing()                                    │
│  ├─ getJobStatus()                                             │
│  └─ getQueueStats()                                            │
│                                                                 │
└────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Sequence

```
Timeline:
T0:     User selects ZIP
        │
T0+0s:  ├─ axios POST /api/upload
        │
T0+1s:  ├─ multer processes file
        │  ├─ Uploads to S3 (async, returns promise)
        │  └─ Saves to local (sync, immediate)
        │
T0+2s:  ├─ uploadController creates DB record
        │  └─ user.uploads[new] = {status: "processing", ...}
        │
T0+3s:  ├─ Return 202 Accepted to frontend
        │  └─ Frontend receives uploadId
        │
T0+4s:  ├─ Frontend polling starts
        │  ├─ GET /api/upload/status/:uploadId
        │  └─ Response: {status: "processing"}
        │
T0+5s:  ├─ setImmediate triggers background job
        │  └─ processZipFile() starts
        │
T0+6s:  ├─ Background: Download from S3 complete
        │  ├─ Extract ZIP in progress
        │  └─ Frontend polls again (status: processing)
        │
T0+10s: ├─ Background: File tree built
        │  ├─ Project created in MongoDB
        │  ├─ update user.uploads[].status = "completed"
        │  └─ save result = {projectId, totalFiles, ...}
        │
T0+11s: ├─ Frontend polling detects status change
        │  ├─ Response: {status: "completed", result: {projectId}}
        │  └─ Navigate to /editor/{projectId}
        │
T0+12s: └─ User sees extracted files in editor! ✅
```

---

## Database Schema Changes

```javascript
User Schema (additions):
{
  _id: ObjectId,
  email: String,
  // ... existing fields ...
  
  // NEW: Upload history tracking
  uploads: [{
    _id: ObjectId,
    filename: String,           // S3 key or local path
    originalFilename: String,    // User's file name
    fileUrl: String,            // S3 URL or local path
    fileSize: Number,
    status: String,             // "processing" | "completed" | "failed"
    
    result: {
      projectId: ObjectId,      // Reference to Project
      totalFiles: Number,       // Count of extracted files
      totalSize: Number,        // Total content size
      completedAt: Date
    },
    
    error: String,              // Error message if failed
    createdAt: Date,
    updatedAt: Date
  }]
}

Project Schema (referenced by Upload):
{
  _id: ObjectId,
  owner: ObjectId,             // User ID
  name: String,                // Project name
  description: String,
  fileTree: Object,            // File structure
  languages: [String],         // Detected languages
  totalFiles: Number,
  totalSize: Number,
  createdAt: Date,
  updatedAt: Date
}
```

---

## Error Handling Flow

```
Error during upload?
├─ Save upload with status: "failed"
├─ Include error message
├─ Frontend detects error when polling
├─ Display error to user
└─ User can retry or delete

Error during S3 upload?
├─ Fallback to local filesystem
├─ Continue processing
└─ Still succeeds! ✅

Error during ZIP extraction?
├─ Set status: "failed"
├─ Save error details
├─ Don't create Project record
├─ Frontend displays error
└─ User can retry

Error in background processing?
├─ Caught by try-catch
├─ Logged to console + file
├─ Update DB with error
├─ Frontend polling will show "failed" status
└─ User receives error notification
```

---

## Fallback/Resilience Pattern

```
Primary Path (Normal):
  User Upload → S3 Upload → Process → DB Update → Success

Fallback Path (S3 Unavailable):
  User Upload → Local Upload → Process → DB Update → Success

Detection Logic:
  if (AWS_S3_BUCKET && AWS_ACCESS_KEY_ID) {
    // Use S3
  } else {
    // Use local filesystem
  }

Recovery:
  - Both paths write to MongoDB
  - Both return same API response format
  - Frontend doesn't know which was used
  - Graceful degradation ✅
```

---

## Performance Characteristics

```
Small File (1-10 MB):
  T0:     Upload starts
  T0+1s:  File on S3
  T0+2s:  Processing starts
  T0+3s:  Complete ✅
  Total:  3 seconds

Medium File (50-100 MB):
  T0:     Upload starts
  T0+2s:  File on S3
  T0+3s:  Processing starts
  T0+8s:  Complete ✅
  Total:  8 seconds

Large File (500 MB - 1 GB):
  T0:     Upload starts
  T0+5s:  File on S3
  T0+6s:  Processing starts
  T0+30s: Complete ✅
  Total:  30 seconds

Bottleneck Analysis:
  1. User upload speed: ~10-20 MB/s (network dependent)
  2. S3 upload: ~5-50 MB/s (AWS dependent)
  3. ZIP extraction: ~5-20 MB/s (CPU dependent)
  4. Limiting factor: File count, not total size
```

---

## Monitoring & Observability

```
Logs to Monitor:

1. Backend Console
   - "Starting ZIP processing" (successful start)
   - "ZIP extracted: 45 files" (progress)
   - "Project created" (success)
   - "Error: ..." (failures)

2. Database Queries
   - Watch user.uploads[] growth
   - Monitor Project creation rate
   - Track failed upload count

3. AWS CloudWatch
   - S3 PUT request metrics
   - Upload size distribution
   - Error rate

4. Application Metrics
   - Average processing time
   - Success/failure ratio
   - Queue depth (if using BullMQ)
```

---

## Cost Structure

```
AWS S3 (for 100 uploads/month, 100MB each):

Storage:     
  100 uploads × 100MB = 10GB = $0.23/month

Data Transfer:
  100 × 2 (PUT + GET) × 0.1MB metadata = negligible

API Calls:
  100 uploads × 2 (PUT, GET) = 200 requests
  200 × $0.0004 = $0.08/month

Total: ~$0.31/month = 99% within free tier! 💰

MongoDB (for tracking 100 uploads):
  Each upload record: ~500 bytes
  100 × 500 = 50KB ≈ Free tier
```

---

**This architecture provides scalability, reliability, and cost-effectiveness!**
