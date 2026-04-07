# ☁️ Cloudinary Cloud Upload Configuration

Complete guide to set up Cloudinary for ZIP file uploads.

---

## Prerequisites

- Node.js (v14+) installed
- MongoDB running locally or via Atlas
- npm or yarn package manager

---

## Step 1: Create Cloudinary Account

1. Go to https://cloudinary.com
2. Click **"Sign Up Free"** button
3. Choose your sign-up method (Google, GitHub, or email)
4. Verify email address
5. You should land on **Cloudinary Dashboard**

---

## Step 2: Get Cloudinary Credentials

### Location: Cloudinary Dashboard

1. Log in to https://cloudinary.com/console/
2. Look at the top of the page - you'll see:
   - **Cloud Name** (e.g., `dpq2nzrv4`)
   - **API Key** (e.g., `123456789`)
   - **API Secret** (e.g., `abc-def-ghi`)

3. **Important**: Don't share API Secret!

### Example Credentials
```
Cloud Name:  dpq2nzrv4
API Key:     123456789
API Secret:  aBc-DeF-GhI-JkL-MnO
```

---

## Step 3: Copy Credentials to .env

Create/update `backend/.env`:

```bash
# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name_here
CLOUDINARY_API_KEY=your_api_key_here
CLOUDINARY_API_SECRET=your_api_secret_here
```

### Example .env
```bash
CLOUDINARY_CLOUD_NAME=dpq2nzrv4
CLOUDINARY_API_KEY=123456789
CLOUDINARY_API_SECRET=aBc-DeF-GhI-JkL-MnO

# Rest of your config
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/zip2extract
JWT_SECRET=your_jwt_secret_here
NODE_ENV=development
```

**⚠️ IMPORTANT**: 
- Never commit `.env` to git
- Add `.env` to `.gitignore`
- Keep API Secret confidential

---

## Step 4: Install Dependencies

```bash
cd backend
npm install
```

This installs:
- `cloudinary` - Cloudinary SDK
- `multer-storage-cloudinary` - Storage adapter for uploads

---

## Step 5: Test Configuration

```bash
npm run dev
```

**Expected output:**
```
✅ Connected to MongoDB
✅ Server running on port 5000
```

---

## Step 6: Test Upload

### Via Frontend UI
1. Open http://localhost:3000
2. Go to Dashboard
3. Upload a ZIP file
4. Check for "Upload started" message
5. Monitor browser console for status

### Via curl (Terminal)
```bash
# Get auth token first
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'

# Use token in upload
curl -X POST http://localhost:5000/api/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@yourfile.zip"

# Response:
# {"success":true,"uploadId":"...","status":"processing"}
```

---

## Cloudinary Features

### Free Tier Includes
- ✅ 25GB storage
- ✅ 50,000 transformations/month
- ✅ Unlimited API calls
- ✅ 5GB bandwidth/month
- ✅ 1 named transformation
- ✅ Basic analytics

### Paid Tiers (if needed)
- **Advanced**: $99/month - 1TB storage
- **Pro**: $299/month - 5TB storage
- **Business**: Custom - Unlimited

For more details: https://cloudinary.com/pricing

---

## Verify Upload Works

### Check Cloudinary Dashboard
1. Go to https://cloudinary.com/console/media_library
2. You should see uploaded ZIP files in "zip-uploads" folder
3. Each file shows:
   - File name
   - Upload date
   - File size
   - Public URL

### Monitor Backend
```bash
tail -f backend/logs/app.log | grep -i "cloudinary\|upload\|processing"
```

---

## Troubleshooting

### "Cannot find module 'cloudinary'"
```bash
cd backend
npm install cloudinary multer-storage-cloudinary
```

### "Cloudinary credentials not configured"
- Check `.env` file exists
- Verify variable names:
  - `CLOUDINARY_CLOUD_NAME` ✓
  - `CLOUDINARY_API_KEY` ✓
  - `CLOUDINARY_API_SECRET` ✓
- No typos in names
- Restart server: `ctrl+c` then `npm run dev`

### "Access Denied" errors
- Verify credentials copied correctly
- Check no extra spaces in `.env`
- Regenerate API Key in Cloudinary Dashboard if needed

### Upload hangs or fails
- Check file size (max 2.5GB)
- Verify file is valid ZIP: `unzip -t yourfile.zip`
- Check internet connection
- Monitor backend logs: `npm run dev 2>&1 | tail -20`

### File not appearing in Cloudinary Dashboard
- Wait 5-10 seconds (async upload)
- Refresh Media Library page
- Check backend logs for errors
- Check MongoDB upload record created

---

## Common Operations

### View Upload Stats
```json
GET https://api.cloudinary.com/v1_1/{cloud_name}/resources/raw
Headers: Authorization: Basic {base64(api_key:api_secret)}
```

### Delete Old Uploads
```bash
# From Cloudinary Dashboard
1. Go to Media Library
2. Select files in "zip-uploads" folder
3. Click "Delete"
```

### Generate Signed URLs
Useful for private/secure file access:
```javascript
const cloudinary = require('cloudinary').v2;

const signedUrl = cloudinary.url('zip-uploads/filename.zip', {
  secure: true,
  sign_url: true,
  type: 'authenticated',
  resource_type: 'raw'
});
```

---

## Security Best Practices

### 1. Protect API Secret
```bash
# ❌ WRONG
const secret = "abc123def456"; // Hardcoded

# ✅ RIGHT
const secret = process.env.CLOUDINARY_API_SECRET; // From .env
```

### 2. Use .gitignore
```bash
# .gitignore
.env
.env.local
.env.production.local
```

### 3. Rotate Keys Periodically
1. Go to https://cloudinary.com/console/settings/security
2. Generate new API Key
3. Update `.env`
4. Delete old key

### 4. Limit API Key Permissions
In Cloudinary Console:
- Settings → Security
- Restrict to specific IPs if possible
- Limit to ZIP uploads only (resource_type: raw)

### 5. Monitor Activity
```
https://cloudinary.com/console/audit
```

---

## Performance Tips

### Optimize for ZIP Files
```javascript
// In uploadMiddleware.js (already configured)
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    resource_type: 'raw',  // ZIP files are binary
    folder: 'zip-uploads',
    unique_filename: true  // Prevent overwrites
  }
});
```

### Monitor Upload Speed
- Small ZIP (1-10 MB): < 2 seconds
- Medium ZIP (50-100 MB): 5-10 seconds
- Large ZIP (500 MB - 1 GB): 30-60 seconds

Speed depends on:
- Your internet upload speed
- File compression ratio
- Cloudinary server load

---

## Cost Estimation

### For 100 uploads/month
- **Storage**: 100 × 100MB = 10GB = Within free tier ✅
- **Bandwidth**: ~1GB download = Within free tier ✅
- **API Calls**: Unlimited ✅
- **Cost**: **$0/month** (free tier)

### For 1000 uploads/month
- **Storage**: 1TB = Requires paid plan
- **Recommended**: Starter ($99/month)
- **Includes**: 1TB storage + more bandwidth

### Monitoring Costs
1. Go to https://cloudinary.com/console/billing/usage
2. View current month's usage
3. Set spending limits in Settings

---

## Deployment Checklist

- [ ] Cloudinary account created
- [ ] Credentials copied to `.env`
- [ ] Dependencies installed (`npm install`)
- [ ] Backend running (`npm run dev`)
- [ ] Test upload successful
- [ ] File visible in Cloudinary Dashboard
- [ ] Processing works (file tree extracted)
- [ ] `.env` added to `.gitignore`
- [ ] Credentials secured (not in git)

---

## Next Steps

1. **Test locally**: Follow "Test Upload" section above
2. **Monitor production**: Set up alerts in Cloudinary Console
3. **Cleanup old files**: Use cron job (already in code) to auto-delete
4. **Optimize storage**: Consider image optimization for thumbnails
5. **Backup**: Enable versioning (1 month retention) in Cloudinary

---

## Resources

| Resource | Link |
|----------|------|
| Cloudinary Dashboard | https://cloudinary.com/console/ |
| Documentation | https://cloudinary.com/documentation |
| API Reference | https://cloudinary.com/documentation/cloudinary_api |
| Community | https://support.cloudinary.com/ |
| Pricing | https://cloudinary.com/pricing |
| Status Page | https://status.cloudinary.com/ |

---

## Support

### Cloudinary Support
- Email: support@cloudinary.com
- Community: https://community.cloudinary.com/
- Status: https://status.cloudinary.com/

### Your Application
- Logs: `backend/logs/app.log`
- Frontend console: Browser DevTools
- MongoDB: Check user.uploads[] array

---

**You're all set! Start uploading ZIPs with Cloudinary! 🚀**
