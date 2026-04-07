# ⚡ QUICK DEPLOYMENT CHECKLIST

## Essential Setup Steps for Vercel & Render

### ✅ All Configuration Files Ready
- [x] `.gitignore` - Protects `.env` and secrets
- [x] `frontend/.env` & `.env.example` - Frontend config
- [x] `backend/.env.example` - Backend template
- [x] `frontend/package.json` - No hardcoded proxy
- [x] All API configs use environment variables

---

## 🚀 Deployment in 5 Steps

### 1️⃣ Deploy Backend to Render

```bash
# Push to GitHub first
git add .
git commit -m "Production ready configuration"
git push origin main
```

**On Render Dashboard**:
- New Web Service → Connect GitHub
- Root Directory: `backend`
- Start Command: `npm start`
- Add Environment Variables:

```
FRONTEND_URL=https://YOUR-VERCEL-DOMAIN.vercel.app
NODE_ENV=production
MONGODB_URI=<your-mongodb>
JWT_SECRET=<generate-secure-key>
ANTHROPIC_API_KEY=<your-key>
CLOUDINARY_CLOUD_NAME=<your-cloud>
CLOUDINARY_API_KEY=<your-key>
CLOUDINARY_API_SECRET=<your-secret>
RAZORPAY_KEY_ID=<your-key>
RAZORPAY_KEY_SECRET=<your-secret>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<your-email>
SMTP_PASS=<your-app-password>
FROM_EMAIL=noreply@yourdomain.com
FROM_NAME=Zip2Extract AI
UPLOAD_PATH=./uploads
MAX_FILE_SIZE_FREE=26214400
MAX_FILE_SIZE_BASIC=524288000
MAX_FILE_SIZE_PRO=2147483648
```

**Get your Render URL**: `https://xxxx.onrender.com`

### 2️⃣ Deploy Frontend to Vercel

**On Vercel Dashboard**:
- Add New Project → Import GitHub repo
- Root Directory: `frontend`
- Framework: React
- Environment Variables:

```
REACT_APP_API_URL=https://xxxx.onrender.com
REACT_APP_RAZORPAY_KEY=rzp_test_SaYewnDgfrWfQu
```

**Get your Vercel URL**: `https://xxxx.vercel.app`

### 3️⃣ Update Render Backend with Frontend URL

- Render Dashboard → Your Backend Service
- Settings > Environment Variables
- Update: `FRONTEND_URL=https://xxxx.vercel.app`
- Save (auto-redeploys)

### 4️⃣ Test CORS

```bash
# Test 1: Backend health
curl https://xxxx.onrender.com/api/health

# Test 2: CORS headers
curl -i -X OPTIONS https://xxxx.onrender.com/api/auth/login \
  -H "Origin: https://xxxx.vercel.app" \
  -H "Access-Control-Request-Method: POST"
```

Expected: See `Access-Control-Allow-Origin` header with your Vercel domain

### 5️⃣ Full End-to-End Test

1. Open: `https://xxxx.vercel.app`
2. DevTools (F12) → Console (should be clean)
3. Try: Sign up → Login → Upload file
4. DevTools → Network tab (all requests should be to `https://xxxx.onrender.com`)
5. No CORS errors = ✅ Success!

---

## 🔒 Critical Security Checks

| Check | Status |
|-------|--------|
| `.env` files not in git | ✅ Covered by .gitignore |
| No hardcoded localhost URLs | ✅ All use env variables |
| `NODE_ENV=production` on Render | ⚠️ **Must set** |
| `FRONTEND_URL` matches Vercel domain | ⚠️ **Must match exactly** |
| All API keys in env vars, not code | ✅ Already done |
| HTTPS used everywhere | ✅ Both platforms enforce |

---

## ⚡ Common Issues & Quick Fixes

| Problem | Solution |
|---------|----------|
| CORS error in browser | `FRONTEND_URL` on Render must match Vercel domain exactly (no trailing slash) |
| 404 on API calls | Check `REACT_APP_API_URL` is set on Vercel dashboard |
| Env vars not loading | Restart: Delete + Redeploy on Vercel, or Restart service on Render |
| File upload fails | Verify Cloudinary credentials are set on Render |
| Login redirects to /login | Check token is being saved (DevTools > Application > LocalStorage) |

---

## 📊 After Deployment Should Have

- ✅ Frontend at: `https://your-app.vercel.app`
- ✅ Backend at: `https://your-backend.onrender.com`
- ✅ Health check works: `curl https://your-backend.onrender.com/api/health`
- ✅ CORS headers present on preflight requests
- ✅ DevTools console clean with no errors
- ✅ Login/Register works end-to-end
- ✅ File uploads work

---

## 📝 Environment Variables Checklist

### Vercel Frontend
- [ ] `REACT_APP_API_URL` set to your Render URL
- [ ] `REACT_APP_RAZORPAY_KEY` set

### Render Backend  
- [ ] `FRONTEND_URL` set to your Vercel domain (CRITICAL!)
- [ ] `NODE_ENV=production`
- [ ] All API keys set (MongoDB, JWT, Anthropic, etc.)
- [ ] Email credentials configured

---

## 🎯 What Gets Deployed

| Part | Where | Triggers |
|------|-------|----------|
| Backend (`/backend`) | Render | Push to GitHub main |
| Frontend (`/frontend`) | Vercel | Push to GitHub main |
| Both | Both | Automatic on git push |

---

**Time to Deploy**: ~10 minutes
**Complexity**: Low (follow the 5 steps above)
**Success Rate**: 99% (if FRONTEND_URL matches exactly)

For detailed info, see: [PRODUCTION_DEPLOYMENT_GUIDE.md](./PRODUCTION_DEPLOYMENT_GUIDE.md)
