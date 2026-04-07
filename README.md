# ⚡ Zip2Extract AI — Full-Stack SaaS Platform

> Cloud-based code exploration platform with VS Code-like editor, AI analysis, OTP login, and subscription plans.

## 🏗️ Project Structure

```
zip2extract/
├── backend/                  # Node.js + Express API
│   ├── config/
│   │   └── plans.js          # Plan limits config
│   ├── controllers/
│   │   ├── authController.js  # Register, Login, OTP
│   │   ├── fileController.js  # Upload, Extract, Search
│   │   ├── premiumController.js # Razorpay payment
│   │   ├── aiController.js    # AI code analysis
│   │   └── adminController.js # Admin dashboard
│   ├── middleware/
│   │   ├── auth.js            # JWT auth guard
│   │   ├── errorHandler.js    # Global error handler
│   │   └── rateLimiter.js     # Rate limiting
│   ├── models/
│   │   ├── User.js            # User schema
│   │   ├── OTP.js             # OTP schema (auto-expiry)
│   │   └── Project.js         # Project + file tree schema
│   ├── routes/
│   │   ├── auth.js            # /api/auth/*
│   │   ├── files.js           # /api/files/*
│   │   ├── premium.js         # /api/premium/*
│   │   ├── ai.js              # /api/ai/*
│   │   └── admin.js           # /api/admin/*
│   ├── services/
│   │   ├── emailService.js    # Nodemailer + templates
│   │   └── fileService.js     # AdmZip extraction
│   ├── utils/
│   │   ├── logger.js          # Winston logger
│   │   ├── generateToken.js   # JWT token
│   │   └── cronJobs.js        # Daily subscription checks
│   ├── server.js              # App entry point
│   └── package.json
│
└── frontend/                  # React SPA
    ├── src/
    │   ├── App.jsx             # Routes & providers
    │   ├── context/
    │   │   └── AuthContext.jsx # Global auth state
    │   ├── services/
    │   │   └── api.js          # Axios instance
    │   ├── pages/
    │   │   ├── LandingPage     # Marketing homepage
    │   │   ├── LoginPage       # Email/password login
    │   │   ├── RegisterPage    # Account creation
    │   │   ├── OTPPage         # Passwordless OTP flow
    │   │   ├── DashboardPage   # Project list + upload
    │   │   ├── EditorPage      # Monaco editor + file tree
    │   │   ├── PremiumPage     # Upgrade/subscription
    │   │   ├── ProfilePage     # User settings
    │   │   └── AdminPage       # Admin dashboard
    │   ├── components/
    │   │   └── Layout/Navbar   # Top navigation
    │   └── styles/
    │       └── globals.css     # CSS variables + base styles
    └── package.json
```

## ⚡ API Routes

### Auth — `/api/auth`
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register with email + password |
| POST | `/login` | Login with password |
| POST | `/send-otp` | Send OTP to email |
| POST | `/verify-otp` | Verify OTP & login |
| GET | `/me` | Get current user |
| PUT | `/update-profile` | Update name |
| PUT | `/change-password` | Change password |

### Files — `/api/files`
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/upload` | Upload ZIP (enforces plan limits) |
| GET | `/projects` | List all user projects |
| GET | `/projects/:id` | Get project with file tree |
| DELETE | `/projects/:id` | Delete project |
| GET | `/projects/:id/file?path=` | Get file content |
| POST | `/projects/:id/search` | Search inside project |

### Premium — `/api/premium`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/plans` | Get all plans |
| POST | `/create-order` | Create Razorpay order |
| POST | `/verify-payment` | Verify & activate subscription |

### AI — `/api/ai`
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/explain` | AI code explanation |
| POST | `/summarize` | Summarize project |

### Admin — `/api/admin` (admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | Stats: users, revenue, projects |
| GET | `/users` | List users with search/filter |
| PUT | `/users/:id` | Update user plan/role |

## 📊 Plan Limits

| Plan | Upload Limit | Uploads/mo | AI Requests | Price |
|------|-------------|------------|-------------|-------|
| Free | 25MB | 5 | 3 | Free |
| Basic | 500MB | 50 | 50 | ₹299 |
| Pro | 2GB | 200 | 200 | ₹999 |
| Premium | Unlimited | Unlimited | Unlimited | ₹2499 |

## 🚀 Quick Start

### 1. Clone & Install

```bash
# Backend
cd backend
npm install
cp .env.example .env
# Fill in your .env values

# Frontend
cd ../frontend
npm install
cp .env.example .env
```

### 2. Start MongoDB
```bash
mongod --dbpath /data/db
```

### 3. Run Dev Servers
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm start
```

### 4. Create Admin User
```bash
# In MongoDB shell or Compass:
db.users.updateOne({ email: "your@email.com" }, { $set: { isAdmin: true } })
```

## 🌐 Deployment

### Backend → Render
1. Create Web Service on render.com
2. Build: `npm install`
3. Start: `node server.js`
4. Add all env variables from `.env.example`

### Frontend → Vercel
1. Import repo on vercel.com
2. Root: `frontend/`
3. Build: `npm run build`
4. Add `REACT_APP_API_URL=https://your-backend.onrender.com/api`

### Add Razorpay to Frontend
Add this script to `frontend/public/index.html` before `</body>`:
```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

## 🔐 Environment Variables

```env
# Backend .env
PORT=5000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/zip2extract
JWT_SECRET=your_super_secret_256bit_key
JWT_EXPIRE=7d
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
FROM_EMAIL=noreply@zip2extract.com
FROM_NAME=Zip2Extract AI
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=your_secret
FRONTEND_URL=https://zip2extract.vercel.app
UPLOAD_PATH=./uploads
```

## 🗺️ Roadmap

### Phase 2 (Next)
- [ ] Real AI integration (OpenAI/Claude API)
- [ ] Save edited files (Pro feature)
- [ ] Live HTML preview
- [ ] AWS S3 cloud storage

### Phase 3 (Future)
- [ ] GitHub repo import
- [ ] Team collaboration
- [ ] Real-time multiplayer editing
- [ ] VS Code extension
