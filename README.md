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

