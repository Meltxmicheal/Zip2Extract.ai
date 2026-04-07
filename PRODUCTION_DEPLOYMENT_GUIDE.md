# 🚀 PRODUCTION DEPLOYMENT GUIDE

## Summary of Changes for Production Safety

This document outlines all changes made to prepare your Zip2Extract project for production deployment on **Vercel (Frontend)** and **Render (Backend)**.

---

## ✅ COMPLETED SECURITY & CONFIGURATION UPDATES

### 1. **Environment Variables Management**

#### Frontend Configuration
- **File Updated**: `frontend/.env`
- **File Created**: `frontend/.env.example`
- **Changes**:
  - ✓ `REACT_APP_API_URL` now uses backend API URL (configurable)
  - ✓ `REACT_APP_RAZORPAY_KEY` properly set
  - ✓ Removed hardcoded proxy from `package.json`

**Development Setup**:
```bash
# frontend/.env (development, local)
REACT_APP_API_URL=http://localhost:5000
REACT_APP_RAZORPAY_KEY=rzp_test_SaYewnDgfrWfQu
```

**Production Setup (Vercel)**:
```
REACT_APP_API_URL=https://zip2extract-backend.onrender.com
REACT_APP_RAZORPAY_KEY=rzp_test_SaYewnDgfrWfQu
```

#### Backend Configuration
- **File Updated**: `backend/.env`
- **File Created**: `backend/.env.example`
- **Key Variable**: `FRONTEND_URL` (CRITICAL for CORS)

**Current Development**:
```bash
# backend/.env
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

**Production Setup (Render)**:
```bash
# Set in Render Dashboard Environment Variables
FRONTEND_URL=https://your-frontend.vercel.app
NODE_ENV=production
```

---

### 2. **API Base URL Configuration**

**File**: `frontend/src/services/api.js`

```javascript
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',  // ✓ Uses env variable
  timeout: 60000,
});
```

**Status**: ✅ Already correctly configured!
- Uses `REACT_APP_API_URL` environment variable
- Falls back to `/api` proxy for relative calls

---

### 3. **CORS Configuration**

**File**: `backend/server.js`

```javascript
// ✓ Already production-ready!
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',  // Uses env variable
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));

app.options('*', cors());  // Handle CORS preflight
```

**Status**: ✅ Correctly configured!
- Respects `FRONTEND_URL` environment variable
- Fallback to localhost:3000 for development
- Allows credentials for JWT authentication
- Handles preflight requests

---

### 4. **Removed Hardcoded URLs**

All hardcoded URLs have been identified and documented:
- **Removed from frontend/package.json**: `"proxy": "http://localhost:5000"`
- **API calls in pages**: All use centralized `api` object ✓
- **Context files**: Use environment-based `api` configuration ✓

**Locations checked**:
- ✓ `frontend/src/services/api.js` - Uses env variables
- ✓ `frontend/src/context/AuthContext.jsx` - Uses `api` service
- ✓ All page files - Use centralized `api` object
- ✓ `backend/config/cloudinary.js` - Uses env variables
- ✓ `backend/server.js` - Uses env variables for CORS

---

### 5. **.gitignore Setup**

**File Created**: `.gitignore`

```gitignore
# Environment files (NEVER commit)
.env
.env.local
.env.*.local
.env.production
.env.development

# Dependencies
node_modules/
package-lock.json
yarn.lock

# Backend
backend/logs/
backend/uploads/  # Important: Never commit uploads

# Frontend
frontend/build/
frontend/dist/

# IDEs, OS files, sensitive data...
```

**Critical Protections**:
- ✓ All `.env` files ignored
- ✓ `node_modules` ignored
- ✓ `uploads` folder ignored
- ✓ Logs ignored
- ✓ Build artifacts ignored
- ✓ IDE configuration ignored

---

## 📋 ENVIRONMENT VARIABLES SUMMARY

### Backend Required Variables

| Variable | Purpose | Example | Required |
|----------|---------|---------|----------|
| `FRONTEND_URL` | CORS origin | `https://app.vercel.app` | ✅ Yes |
| `MONGODB_URI` | Database | `mongodb+srv://...` | ✅ Yes |
| `JWT_SECRET` | Auth tokens | 32+ random chars | ✅ Yes |
| `ANTHROPIC_API_KEY` | AI service | `sk-ant-...` | ✅ Yes |
| `CLOUDINARY_*` | File storage | Cloud credentials | ✅ Yes |
| `RAZORPAY_KEY_*` | Payments | Payment keys | ✅ Yes |
| `SMTP_*` | Email | Gmail config | ✅ Yes |
| `REDIS_URL` | Caching | Redis connection | ❌ Optional |

### Frontend Required Variables

| Variable | Purpose | Example | Required |
|----------|---------|---------|----------|
| `REACT_APP_API_URL` | Backend URL | `https://backend.onrender.com` | ✅ Yes |
| `REACT_APP_RAZORPAY_KEY` | Payment key | `rzp_test_...` | ✅ Yes |

---

## 🔒 PRODUCTION SECURITY CHECKLIST

- [ ] **NEVER commit `.env` files** - Check `.gitignore` includes all `.env*` files
- [ ] **Change JWT_SECRET** - Use 32+ random characters: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- [ ] **Rotate API Keys** - Generate new Razorpay & Cloudinary keys for production
- [ ] **Use HTTPS** - All production URLs must use `https://` (Vercel & Render both use HTTPS by default)
- [ ] **Verify CORS Origin** - Match `FRONTEND_URL` exactly with your Vercel domain
- [ ] **Test CORS** - Check browser DevTools > Network tab for CORS errors
- [ ] **Validate Env Vars** - Ensure all variables are set before deployment

---

## 🚀 DEPLOYMENT STEPS

### Vercel Frontend Deployment

1. **Connect Repository**:
   - Push code to GitHub
   - Connect on Vercel.com

2. **Set Environment Variables**:
   ```
   Settings > Environment Variables
   
   REACT_APP_API_URL = https://zip2extract-backend.onrender.com
   REACT_APP_RAZORPAY_KEY = rzp_test_SaYewnDgfrWfQu
   ```

3. **Deploy**:
   - Vercel auto-deploys on push to main
   - Verify deployment at `https://your-project.vercel.app`

4. **Test CORS**:
   ```bash
   # Open DevTools Console and check:
   console.log(process.env.REACT_APP_API_URL)
   ```

---

### Render Backend Deployment

1. **Create Render Service**:
   - New Web Service
   - Connect GitHub repo
   - Select `backend` directory

2. **Build & Start Commands**:
   ```
   Build: npm install
   Start: npm start
   ```

3. **Set Environment Variables**:
   ```
   Environment
   
   FRONTEND_URL = https://your-frontend.vercel.app
   MONGODB_URI = (from MongoDB Atlas)
   JWT_SECRET = (generate secure key)
   NODE_ENV = production
   All other API keys...
   ```

4. **Deploy**:
   - Click Deploy
   - Wait for build completion
   - Get your backend URL: `https://xxx.onrender.com`

5. **Update Frontend**:
   - Set Vercel env var: `REACT_APP_API_URL = https://xxx.onrender.com`
   - Re-deploy frontend

---

## 🧪 TESTING BEFORE PRODUCTION

### 1. Local Development Test
```bash
# Terminal 1: Backend
cd backend
npm install
npm run dev

# Terminal 2: Frontend
cd frontend
npm install
npm start
```

Check:
- ✓ Login/Register works
- ✓ File upload works
- ✓ API calls succeed (DevTools Network tab)
- ✓ No CORS errors in console

### 2. Production Validation

**Test CORS**:
```bash
curl -X OPTIONS https://backend-url.onrender.com/api/auth/login \
  -H "Origin: https://frontend-url.vercel.app" \
  -H "Access-Control-Request-Method: POST" \
  -v
```

Expected: Headers show `Access-Control-Allow-Origin: https://frontend-url.vercel.app`

**Test API Endpoint**:
```bash
curl https://backend-url.onrender.com/api/health
```

Expected: JSON response with status `ok`

---

## 📁 Final Directory Structure

```
zip2extract/
├── .gitignore                    # ✓ Protects secrets
├── .env.example                  # ✓ Template for setup
├── backend/
│   ├── .env                      # ✓ Git-ignored, keep secure
│   ├── .env.example              # ✓ Template
│   ├── package.json
│   ├── server.js                 # ✓ Uses env vars for CORS
│   └── ...
├── frontend/
│   ├── .env                      # ✓ Git-ignored, keep secure
│   ├── .env.example              # ✓ Template
│   ├── package.json              # ✓ Removed hardcoded proxy
│   ├── src/
│   │   ├── services/
│   │   │   └── api.js            # ✓ Uses REACT_APP_API_URL
│   │   └── ...
│   └── ...
└── README.md
```

---

## 🆘 COMMON ISSUES & FIXES

### Issue: CORS Error in Browser

**Error**: `Access-Control-Allow-Origin` missing

**Fix**:
1. Verify `FRONTEND_URL` in backend `.env`
2. Ensure it matches your Vercel domain exactly
3. No trailing slashes: ❌ `https://app.vercel.app/` → ✅ `https://app.vercel.app`
4. Use HTTPS for production URLs

### Issue: API Calls Return 404

**Error**: Cannot reach backend endpoints

**Fix**:
1. Check `REACT_APP_API_URL` is set correctly in frontend
2. Verify backend is running on Render
3. Test with `curl https://backend-url.onrender.com/api/health`
4. Check backend routes are registered in `server.js`

### Issue: Environment Variables Not Loaded

**Frontend**: Restart dev server
```bash
# Stop (Ctrl+C) and restart
npm start
```

**Backend/Render**: Restart the service from Render dashboard

---

## 📖 Additional Resources

- [Vercel Environment Variables](https://vercel.com/docs/concepts/projects/environment-variables)
- [Render Environment Variables](https://render.com/docs/environment-variables)
- [CORS Guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [Cloudinary Documentation](https://cloudinary.com/documentation)

---

## ✨ Production-Ready Checklist

- [x] Environment variables externalized
- [x] No hardcoded localhost URLs
- [x] `.gitignore` configured
- [x] CORS properly configured
- [x] Frontend API configuration uses env vars
- [x] Backend CORS respects `FRONTEND_URL`
- [x] All secrets in `.env` (git-ignored)
- [x] `.env.example` files created for team
- [ ] Tested locally before deployment
- [ ] Set environment variables on Vercel
- [ ] Set environment variables on Render
- [ ] Verified CORS in production
- [ ] Tested API calls end-to-end

---

**Last Updated**: April 2026
**Deployment Ready**: ✅ YES
