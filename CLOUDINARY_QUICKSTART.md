# 🚀 Quick Start: Cloudinary Migration

You've been migrated from AWS S3 to Cloudinary! Here's how to get started in 10 minutes.

---

## Step 1: Create Cloudinary Account (2 min)

1. Go to https://cloudinary.com
2. Click **"Sign Up Free"**
3. Verify email
4. You're in!

---

## Step 2: Get Credentials (2 min)

1. Log in to https://cloudinary.com/console/
2. Copy these three values:
   - **Cloud Name** (top of page)
   - **API Key** (same area)
   - **API Secret** (same area)

---

## Step 3: Update .env (2 min)

Create/edit `backend/.env`:

```bash
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Add other existing config
MONGODB_URI=...
JWT_SECRET=...
NODE_ENV=development
```

---

## Step 4: Install & Start (2 min)

```bash
cd backend
npm install
npm run dev
```

**Expected:**
```
✅ Connected to MongoDB
✅ Server running on port 5000
```

---

## Step 5: Test Upload (2 min)

1. Open http://localhost:3000
2. Dashboard → Upload ZIP
3. Watch it upload and process
4. ✅ Done!

---

## What Changed?

### Files Removed
- ❌ `backend/config/aws.js` - AWS config
- ❌ AWS packages from package.json

### Files Added  
- ✅ `backend/config/cloudinary.js` - Cloudinary config
- ✅ Cloudinary packages to package.json

### Files Updated
- ✅ `backend/middleware/uploadMiddleware.js` - Now uses Cloudinary
- ✅ `backend/controllers/uploadController.js` - Updated URL handling
- ✅ `backend/services/zipProcessor.js` - HTTPS download instead of S3
- ✅ `.env.example` - Cloudinary variables

### Files Unchanged
- ✅ All API routes (same interface)
- ✅ Frontend code (no changes needed)
- ✅ Database (same schema)
- ✅ Everything else!

---

## Verification

```bash
# Check Cloudinary is configured
npm run dev 2>&1 | head -20

# Should show: "Server running on port 5000"

# Try upload
# Go to http://localhost:3000 → Dashboard → Upload ZIP
# Should complete successfully
```

---

## All Benefits

✅ **Free**: 25GB storage (vs AWS pay-as-you-go)
✅ **Easy**: Single SDK
✅ **Fast**: Global CDN
✅ **No AWS account needed**
✅ **Same upload functionality**
✅ **Same API endpoints**
✅ **Same file extraction**

---

## Detailed Guides

- **Full Setup**: [CLOUDINARY_SETUP.md](CLOUDINARY_SETUP.md)
- **Migration Details**: [MIGRATION_AWS_TO_CLOUDINARY.md](MIGRATION_AWS_TO_CLOUDINARY.md)
- **System Architecture**: [CLOUD_UPLOAD.md](CLOUD_UPLOAD.md)
- **All Docs**: [INDEX.md](INDEX.md)

---

## Troubleshooting

### "Cannot find module 'cloudinary'"
```bash
cd backend
npm install
```

### "Cloudinary credentials not configured"
```bash
# Check .env file exists
cat backend/.env | grep CLOUDINARY

# Should show:
# CLOUDINARY_CLOUD_NAME=...
# CLOUDINARY_API_KEY=...
# CLOUDINARY_API_SECRET=...
```

### Upload doesn't work
1. Check `npm run dev` is running without errors
2. Verify credentials in `.env`
3. Check browser console for errors
4. Check backend logs: `npm run dev 2>&1 | grep -i error`

---

**That's it! You're live with Cloudinary! 🎉**

Questions? See [CLOUDINARY_SETUP.md](CLOUDINARY_SETUP.md) →
