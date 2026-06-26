# ResumeIQ Backend

Production-ready Node.js + Express backend powering all AI features.

---

## QUICK START (15 minutes to working AI)

### Step 1 — Get API keys

| Service | Where | Free? |
|---------|-------|-------|
| Anthropic | console.anthropic.com → API Keys | Pay per use (~$0.003/scan) |
| Supabase | supabase.com → New Project | Free up to 500MB |
| Firebase | console.firebase.google.com | Free up to 10K users |
| RapidAPI | rapidapi.com → JSearch | 200 free requests/month |

### Step 2 — Install and configure

```bash
git clone YOUR_REPO
cd resumeiq-backend
npm install
cp .env.example .env
# Fill in your keys in .env
```

### Step 3 — Set up Supabase database

1. Go to supabase.com → your project → SQL Editor
2. Paste the entire contents of `config/schema.sql`
3. Click Run

### Step 4 — Set up Firebase

1. console.firebase.google.com → your project → Settings → Service Accounts
2. Click "Generate new private key" → download JSON
3. Copy projectId, clientEmail, privateKey into your .env

### Step 5 — Run locally

```bash
npm run dev
# Server starts on port 3000
# Visit http://localhost:3000/health to confirm
```

### Step 6 — Update Expo app

In your Expo app, open `lib/api/client.ts`:
```typescript
const BASE_URL = 'http://YOUR_COMPUTER_IP:3000';
// Find your IP: Mac → `ipconfig getifaddr en0` | Windows → `ipconfig`
```

---

## DEPLOY TO RAILWAY (free hosting)

```bash
# 1. Push to GitHub
git init && git add . && git commit -m "ResumeIQ backend"
git remote add origin YOUR_GITHUB_REPO
git push origin main

# 2. Go to railway.app → New Project → Deploy from GitHub
# 3. Add all .env variables in Railway dashboard → Variables
# 4. Railway auto-deploys and gives you a URL like:
#    https://resumeiq-backend-production.up.railway.app

# 5. Update Expo app BASE_URL to this Railway URL
```

---

## API ENDPOINTS

### Auth
All endpoints (except `/health` and `/api/users/subscription`) require:
```
Authorization: Bearer <Firebase ID Token>
```

### ATS Scoring
```
POST /api/ats/score
Body: { resumeText, jobDescription, resumeId? }
Returns: { atsScore, verdict, keywordMatches, missingKeywords, suggestions, breakdown }
```

### AI Rewriter
```
POST /api/ai/rewrite
Body: { bullets[], targetRole, missingKeywords[], company? }
Returns: { rewrittenBullets, newSummary, skillsToAdd }
```

### Cover Letter
```
POST /api/ai/cover-letter
Body: { resumeText, jobDescription, company, role, tone }
Returns: { coverLetter, subject }
```

### Interview Coach
```
POST /api/ai/interview/questions
Body: { role, company, category, resumeSummary? }
Returns: { questions[] }

POST /api/ai/interview/score
Body: { question, answer, role }
Returns: { score, feedback, improvements, idealAnswer }
```

### Job Matching
```
POST /api/ai/jobs/match
Body: { role, location, skills[], summary, remote? }
Returns: { data: JobMatch[], total }
```

### Resumes CRUD
```
GET    /api/resumes
GET    /api/resumes/:id
POST   /api/resumes
PUT    /api/resumes/:id
DELETE /api/resumes/:id
```

### Applications Tracker
```
GET   /api/ai/applications
POST  /api/ai/applications
PATCH /api/ai/applications/:id
```

---

## MONTHLY COSTS (estimate)

| Service | Free Tier | After Free |
|---------|-----------|------------|
| Anthropic Claude | Pay per use | ~$3 per 1K ATS scans |
| Railway | 500 hrs/month free | $5/month |
| Supabase | 500MB free | $25/month |
| Firebase Auth | 10K users free | $0.0055/user |
| RapidAPI JSearch | 200 req/month | $10/month |
| **Total** | **$0 to launch** | **~$40/month at scale** |

---

## SUBSCRIPTION TIERS

| Feature | Free Trial (7 days) | Basic $4.99/mo | Premium $9.99/mo |
|---------|--------------------|--------------|--------------------|
| ATS Scans | 3 total | Unlimited | Unlimited |
| AI Rewriter | ✗ | ✗ | ✓ |
| Cover Letter | ✗ | ✗ | ✓ |
| Job Matching | ✗ | ✗ | ✓ |
| Interview Coach | ✗ | ✗ | ✓ |
| Resumes | 1 | 5 | Unlimited |
| Templates | 2 | 3 | All |
