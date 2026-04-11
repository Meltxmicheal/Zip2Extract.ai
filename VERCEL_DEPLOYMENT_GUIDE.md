# 🚀 Vercel Frontend Deployment Guide

## Status
- **Backend (Render):** ✅ Live at `https://zip2extract-ai.onrender.com`
- **Frontend (Vercel):** Ready for deployment

---

## Prerequisites
✅ GitHub repository pushed (`https://github.com/Meltxmicheal/Zip2Extract.ai.git`)
✅ Frontend code in `/frontend` directory
✅ `vercel.json` configured
✅ `package.json` with build script

---

## Step-by-Step Deployment

### **Step 1: Create Vercel Account** 🔐
1. Go to [vercel.com](https://vercel.com)
2. Click **Sign Up**
3. Choose **Sign up with GitHub**
4. Authorize Vercel to access your GitHub repositories
5. Complete onboarding

---

### **Step 2: Import Project to Vercel** 📦
1. After login, click **Add New** → **Project**
2. Click **Import Git Repository**
3. Select your repository: `Meltxmicheal/Zip2Extract.ai`
4. Click **Import**

---

### **Step 3: Configure Build Settings** ⚙️

**Vercel will auto-detect React project. Confirm these settings:**

| Setting | Value |
|---------|-------|
| **Framework** | Create React App |
| **Root Directory** | `frontend` |
| **Build Command** | `npm run build` |
| **Output Directory** | `build` |
| **Install Command** | `npm install` |

---

### **Step 4: Set Environment Variables** 🔑

Click **Environment Variables** and add:

```
REACT_APP_API_BASE_URL = https://zip2extract-ai.onrender.com/api
```

**Why?** This tells your React app where to send API requests.

---

### **Step 5: Deploy** 🎉
1. Click **Deploy**
2. Wait for deployment (usually 2-3 minutes)
3. You'll get a URL like: `https://zip2extract-ai.vercel.app`

---

## After Deployment

### **Step 6: Update Backend CORS** 🔄

Your backend needs to allow requests from your Vercel domain:

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Select **zip2extract-api**
3. Go to **Environment**
4. Update `FRONTEND_URL`:
   ```
   FRONTEND_URL = https://zip2extract-ai.vercel.app
   ```
5. Click **Save** (service auto-redeploys)

---

### **Step 7: Test Connection** ✅

1. Open your Vercel URL: `https://zip2extract-ai.vercel.app`
2. Open browser **Developer Tools** (F12)
3. Go to **Console** tab
4. Try logging in or uploading a file
5. Check **Network** tab - should see successful API calls to `zip2extract-ai.onrender.com/api/*`

**Common Issues & Fixes:**

| Issue | Solution |
|-------|----------|
| CORS error in console | Update `FRONTEND_URL` in Render environment |
| API calls failing | Ensure backend has your Vercel URL in `FRONTEND_URL` |
| Blank page | Check React build in **Network** tab |
| 404 on refresh | Vercel's `vercel.json` should handle this ✅ |

---

## Custom Domain Setup (Optional) 🌐

### **Add Custom Domain:**
1. In Vercel dashboard, go to **Domains**
2. Click **Add Domain**
3. Enter your domain (e.g., `zip2extract.com`)
4. Add DNS records shown in Vercel
5. Wait 24-48 hours for DNS propagation

### **Update Backend CORS:**
```
FRONTEND_URL = https://your-custom-domain.com
```

---

## Monitoring & Logging

### **View Deployment Logs:**
1. Go to **Deployments** tab in Vercel
2. Click the latest deployment
3. Click **Build Logs** or **Runtime Logs**
4. Look for errors

### **View Function Logs:**
1. Go to **Functions** tab
2. Select function to watch real-time logs

---

## Performance Tips ⚡

1. **Build Analysis:**
   - Go to Vercel → select project
   - Click **Analytics** to see performance metrics

2. **Minimize Bundle Size:**
   ```bash
   npm run build -- --analyze
   ```

3. **Enable Caching:**
   - Vercel auto-caches assets
   - Static files cached indefinitely if content-hash changes

---

## CI/CD Pipeline ♻️

**Automatic Deployments:**
- Every push to `main` branch → auto-deploys to Vercel
- Preview deployments on Pull Requests
- Rollback available for previous versions

---

## Troubleshooting

### **Deployment Fails:**
```
Check:
1. Frontend code has no TypeScript errors
2. All dependencies installed (npm install)
3. Build command succeeds locally (npm run build)
4. No environment variables missing
```

### **App Shows Blank Page:**
```
1. Check Network tab (F12) - is index.html loading?
2. Check Console tab - any JavaScript errors?
3. Vercel Logs → look for build errors
```

### **API Connection Issues:**
```
1. Check if backend URL correct: https://zip2extract-ai.onrender.com
2. Open backend health: https://zip2extract-ai.onrender.com/api/health
3. Backend CORS must include your Vercel URL
4. Wait 5 minutes after updating FRONTEND_URL in Render
```

---

## Final Checklist ✅

- [ ] Vercel account created
- [ ] Project imported from GitHub
- [ ] Build settings configured (Root: `frontend`)
- [ ] `REACT_APP_API_BASE_URL` environment variable set
- [ ] Deployment successful
- [ ] Vercel URL working
- [ ] Backend `FRONTEND_URL` updated
- [ ] Tested API connection
- [ ] No CORS errors in console

---

## URLs After Deployment

```
Frontend:  https://zip2extract-ai.vercel.app
Backend:   https://zip2extract-ai.onrender.com
API:       https://zip2extract-ai.onrender.com/api
Health:    https://zip2extract-ai.onrender.com/api/health
```

---

## Support

Need help?
1. Check Vercel logs: `Deployments` → Select deployment → `Build Logs`
2. Check browser console: F12 → Console tab
3. Check Render logs: `zip2extract-api` → `Logs`

---

**Deployment Date:** April 8, 2026
**Frontend Framework:** React 18
**Hosting:** Vercel (Optimal for React)
