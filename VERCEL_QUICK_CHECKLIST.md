# ⚡ QUICK DEPLOYMENT CHECKLIST - Vercel Frontend

## Timeline: 15 minutes ⏱️

### **STEP 1: Vercel Setup (2 min)**
- [ ] Go to https://vercel.com
- [ ] Click "Sign Up" → "Sign up with GitHub"
- [ ] Authorize Vercel
- [ ] Complete onboarding

### **STEP 2: Import Project (1 min)**
- [ ] Click "Add New" → "Project"
- [ ] Click "Import Git Repository"
- [ ] Search & select: `Meltxmicheal/Zip2Extract.ai`
- [ ] Click "Import"

### **STEP 3: Configure Build (2 min)**
Vercel should auto-detect. **Verify these are set:**
```
Framework:         Create React App
Root Directory:    frontend      ← IMPORTANT
Build Command:     npm run build
Output Directory:  build
Install Command:   npm install
```
- [ ] All settings confirmed

### **STEP 4: Add Environment Variable (1 min)**
Click "Environment Variables" tab and add:
```
Name:  REACT_APP_API_BASE_URL
Value: https://zip2extract-ai.onrender.com/api
```
- [ ] Environment variable added

### **STEP 5: Deploy (3 min)**
- [ ] Click blue "Deploy" button
- [ ] Wait for green checkmark (✓)
- [ ] Your Vercel URL: https://zip2extract-ai.vercel.app

### **STEP 6: Update Backend (1 min)**
Go to Render Dashboard:
1. Select **zip2extract-api**
2. Go to **Environment**
3. Find `FRONTEND_URL` 
4. Change to: `https://zip2extract-ai.vercel.app`
5. Click **Save**
- [ ] Backend CORS updated

### **STEP 7: Test (5 min)**
- [ ] Open https://zip2extract-ai.vercel.app
- [ ] Press F12 (Developer Tools)
- [ ] Go to **Console** tab
- [ ] Look for any red errors
- [ ] Try logging in
- [ ] Go to **Network** tab
- [ ] Verify API calls to `zip2extract-ai.onrender.com` are successful
- [ ] All tests passed ✓

---

## 🎉 YOU'RE DONE!

Your full-stack app is live:
- **Frontend:** https://zip2extract-ai.vercel.app
- **Backend:** https://zip2extract-ai.onrender.com
- **Repo:** https://github.com/Meltxmicheal/Zip2Extract.ai

---

## ⚠️ If Something Goes Wrong

### Issue: Shows blank page
```
Action: Press F12 → Console tab → Look for red errors
```

### Issue: API calls failing
```
Action: 
1. Backend URL should be: https://zip2extract-ai.onrender.com/api
2. Check Render's FRONTEND_URL is your Vercel URL
3. Wait 2 minutes and refresh
```

### Issue: File upload not working
```
Action:
1. Check Cloudinary is configured in Render environment
2. Open Backend logs: dashboard.render.com → zip2extract-api → Logs
```

---

## After Successful Deployment

- Push any new changes to GitHub (they auto-deploy)
- Monitor logs: Vercel Deployments tab
- Custom domain? Add in Vercel → Domains
