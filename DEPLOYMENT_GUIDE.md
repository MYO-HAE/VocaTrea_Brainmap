# BrainMap Vocab - Deployment Guide

Complete step-by-step instructions for deploying the BrainMap Vocab service to production.

---

## Prerequisites

Before starting deployment, ensure you have:

- ✅ Node.js 20+ installed
- ✅ pnpm 8+ installed (`npm install -g pnpm`)
- ✅ Firebase CLI installed (`npm install -g firebase-tools`)
- ✅ Vercel CLI installed (`npm install -g vercel`) - Optional but recommended
- ✅ Git installed and repository cloned
- ✅ Access to Firebase project (production)
- ✅ Access to Vercel account (for frontend hosting)
- ✅ All API keys and secrets ready (see Environment Variables section)

---

## Step 1: Install Dependencies

```bash
# Navigate to project root
cd "/Users/davidkim/Vocab BrainMap"

# Install all dependencies (frontend + functions)
pnpm install
```

This will install dependencies for both the `frontend` and `functions` workspaces.

---

## Step 2: Configure Environment Variables

### Frontend Environment Variables

Create `frontend/.env.local` with the following variables:

```bash
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Application URL
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app

# Third-Party Services
NEXT_PUBLIC_CHANNEL_TALK_PLUGIN_KEY=your_channel_talk_key
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn
TOSS_PAYMENTS_CLIENT_KEY=your_toss_payments_key

# Optional: Analytics, etc.
```

### Functions Environment Variables

Set Firebase Functions environment variables using Firebase CLI:

```bash
# Set environment variables for Cloud Functions
firebase functions:config:set \
  anthropic.api_key="your_anthropic_api_key" \
  sendgrid.api_key="your_sendgrid_api_key" \
  google.cloud.tts_api_key="your_google_tts_key" \
  toss.payments_secret_key="your_toss_secret_key" \
  app.url="https://your-domain.vercel.app"

# Or set individually:
firebase functions:config:set anthropic.api_key="your_key"
firebase functions:config:set sendgrid.api_key="your_key"
firebase functions:config:set google.cloud.tts_api_key="your_key"
firebase functions:config:set toss.payments_secret_key="your_key"
firebase functions:config:set app.url="https://your-domain.vercel.app"
```

**Note:** For newer Firebase projects, you may need to use `.env` files instead. Check your Firebase project settings.

---

## Step 3: Login to Services

### Firebase Login

```bash
# Login to Firebase
firebase login

# Verify you're logged in
firebase projects:list

# Set the active Firebase project
firebase use your-production-project-id
```

### Vercel Login (if deploying frontend manually)

```bash
# Login to Vercel
vercel login

# Link your project (run from frontend directory)
cd frontend
vercel link
```

---

## Step 4: Build the Application

### Build Frontend

```bash
# From project root
cd frontend
pnpm build

# Verify build succeeded (should create .next directory)
ls -la .next
cd ..
```

### Build Functions

```bash
# From project root
cd functions
pnpm build

# Verify build succeeded (should create lib directory)
ls -la lib
cd ..
```

---

## Step 5: Deploy Firestore Rules and Indexes

```bash
# From project root
firebase deploy --only firestore:rules,firestore:indexes
```

This deploys:
- Security rules from `firestore.rules`
- Database indexes from `firestore.indexes.json`

**Verify:** Check Firebase Console → Firestore → Rules and Indexes tabs.

---

## Step 6: Deploy Cloud Functions

```bash
# From project root
firebase deploy --only functions
```

This will:
1. Build functions (via predeploy hook)
2. Deploy all Cloud Functions
3. Set up scheduled functions (cron jobs)

**Expected Functions:**
- `detectLowEngagement` (scheduled: 8am KST daily)
- `checkMilestoneAchievements` (scheduled: 9am KST daily)
- `checkTrialExpirations` (scheduled: 1am KST daily)
- `regenerateBrainMaps` (scheduled: 2am KST daily)
- `checkGracePeriodExpirations` (scheduled: 9am KST daily)
- Plus all HTTP-triggered functions

**Verify:**
```bash
# List deployed functions
firebase functions:list

# Check function logs
firebase functions:log
```

---

## Step 7: Deploy Frontend to Vercel

### Option A: Using Vercel CLI (Recommended)

```bash
# From frontend directory
cd frontend

# Deploy to production
vercel --prod

# Follow prompts if first time:
# - Link to existing project? Yes
# - Which scope? (select your team)
# - Link to existing project? (select your project)
# - Override settings? No
```

### Option B: Using Vercel Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Import your Git repository
3. Configure:
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend`
   - **Build Command:** `pnpm build` (or `npm run build`)
   - **Output Directory:** `.next`
   - **Install Command:** `pnpm install` (or `npm install`)
4. Add all environment variables from `frontend/.env.local`
5. Deploy

### Option C: Using Automated Deployment Script

```bash
# From project root, run the deployment script
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

The script will:
- Build frontend
- Build functions
- Deploy Firestore rules/indexes
- Deploy Cloud Functions
- Deploy frontend to Vercel (if CLI available)

---

## Step 8: Deploy Storage Rules (if applicable)

```bash
# Deploy Firebase Storage security rules
firebase deploy --only storage
```

---

## Step 9: Post-Deployment Verification

### Verify Cloud Functions

```bash
# List all functions
firebase functions:list

# Check function logs for errors
firebase functions:log --only errors

# Test a specific function (example)
curl https://your-region-your-project.cloudfunctions.net/yourFunctionName
```

### Verify Frontend

1. Visit your Vercel deployment URL
2. Test critical flows:
   - [ ] Parent signup/login
   - [ ] Child login with PIN
   - [ ] Word learning flow
   - [ ] Dashboard loads
   - [ ] Brain map visualization
   - [ ] Payment flow (test mode)

### Verify Scheduled Functions

```bash
# Check scheduled functions are set up
firebase functions:list | grep -E "schedule|scheduled"

# View logs for scheduled functions
firebase functions:log --only scheduled
```

### Verify Environment Variables

```bash
# Check Functions config
firebase functions:config:get

# Verify Vercel env vars in dashboard
# Go to: Vercel Dashboard → Your Project → Settings → Environment Variables
```

---

## Step 10: Configure Custom Domain (Optional)

### Vercel Custom Domain

1. Go to Vercel Dashboard → Your Project → Settings → Domains
2. Add your custom domain
3. Follow DNS configuration instructions
4. Wait for SSL certificate provisioning

### Firebase Hosting (Alternative)

If using Firebase Hosting instead of Vercel:

```bash
# Build frontend for static export
cd frontend
# Update next.config.js to use 'export' output mode
pnpm build

# Deploy to Firebase Hosting
cd ..
firebase deploy --only hosting
```

---

## Step 11: Set Up Monitoring

### Sentry (Error Tracking)

1. Verify `NEXT_PUBLIC_SENTRY_DSN` is set in Vercel
2. Check Sentry dashboard for error reports
3. Set up alerts for critical errors

### Firebase Console

1. Monitor:
   - Functions execution logs
   - Firestore usage
   - Authentication activity
   - Storage usage

### Vercel Analytics

1. Enable Analytics in Vercel Dashboard
2. Monitor:
   - Page views
   - Performance metrics
   - Core Web Vitals

---

## Step 12: Seed Initial Data (if needed)

```bash
# Seed word database (if API endpoint exists)
curl -X POST https://your-region-your-project.cloudfunctions.net/seedWords \
  -H "Content-Type: application/json" \
  -d '{"level": "all"}'
```

Or use Firebase Console to manually add initial data.

---

## Troubleshooting

### Build Failures

```bash
# Clear caches and rebuild
cd frontend
rm -rf .next node_modules
pnpm install
pnpm build

cd ../functions
rm -rf lib node_modules
pnpm install
pnpm build
```

### Deployment Failures

```bash
# Check Firebase project
firebase projects:list
firebase use your-project-id

# Check Vercel project
cd frontend
vercel whoami
vercel ls
```

### Function Deployment Issues

```bash
# Check function logs
firebase functions:log

# View specific function logs
firebase functions:log --only functionName

# Redeploy specific function
firebase deploy --only functions:functionName
```

### Environment Variable Issues

```bash
# Verify Functions config
firebase functions:config:get

# Set missing variables
firebase functions:config:set key.name="value"

# Verify Vercel env vars
vercel env ls
```

---

## Quick Deployment Checklist

- [ ] Dependencies installed (`pnpm install`)
- [ ] Environment variables configured (frontend + functions)
- [ ] Logged into Firebase (`firebase login`)
- [ ] Logged into Vercel (`vercel login`)
- [ ] Firebase project selected (`firebase use`)
- [ ] Frontend built successfully (`cd frontend && pnpm build`)
- [ ] Functions built successfully (`cd functions && pnpm build`)
- [ ] Firestore rules/indexes deployed
- [ ] Cloud Functions deployed
- [ ] Frontend deployed to Vercel
- [ ] Storage rules deployed (if applicable)
- [ ] All functions verified (`firebase functions:list`)
- [ ] Frontend tested on production URL
- [ ] Scheduled functions verified
- [ ] Error monitoring configured

---

## Automated Deployment Script

You can use the provided script for automated deployment:

```bash
# Make script executable
chmod +x scripts/deploy.sh

# Run deployment
./scripts/deploy.sh
```

The script handles:
- ✅ Frontend build
- ✅ Functions build
- ✅ Firestore deployment
- ✅ Functions deployment
- ✅ Vercel deployment (if CLI available)
- ✅ Post-deployment checks

---

## Rollback Procedures

### Rollback Frontend (Vercel)

```bash
# List deployments
vercel ls

# Rollback to previous deployment
vercel rollback [deployment-url]
```

Or use Vercel Dashboard → Deployments → Select previous deployment → Promote to Production

### Rollback Functions

```bash
# View function versions
firebase functions:list

# Redeploy previous version (if you have backup)
# Or fix code and redeploy
firebase deploy --only functions:functionName
```

### Rollback Firestore Rules

```bash
# Restore from backup (if you have one)
firebase deploy --only firestore:rules --force
```

---

## Production Environment URLs

After deployment, note these URLs:

- **Frontend:** `https://your-project.vercel.app`
- **API Functions:** `https://your-region-your-project.cloudfunctions.net`
- **Firebase Console:** `https://console.firebase.google.com/project/your-project`
- **Vercel Dashboard:** `https://vercel.com/your-team/your-project`

---

## Support & Resources

- **Firebase Docs:** https://firebase.google.com/docs
- **Vercel Docs:** https://vercel.com/docs
- **Next.js Docs:** https://nextjs.org/docs
- **Project README:** `README.md`
- **Launch Checklist:** `LAUNCH_CHECKLIST.md`

---

**Last Updated:** Based on current project structure  
**Maintained By:** Development Team





