# NVA Digital Health Solutions — Production Deployment Guide

This repository is configured to run in production across **Netlify**, **Vercel**, **Render**, **Railway**, **Fly.io**, **Google Cloud Run**, or any **Docker / Node.js 22+** host.

---

## 1. Prerequisites (Database & Firebase Auth)

1. **PostgreSQL Database**: Provision a PostgreSQL database (Neon, Supabase, Netlify Postgres, Render PostgreSQL, Railway Postgres, AWS RDS, or Google Cloud SQL).
   - Push the Drizzle schema once from any machine with `DATABASE_URL` (or `SQL_HOST`/`SQL_USER`/`SQL_PASSWORD`/`SQL_DB_NAME`) set:
     ```bash
     npm install
     npm run db:push
     ```
   - Initial platform tiers, sample clinics, and clinic microsites automatically seed on first authenticated or public API boot via `ensureSeedData()`.
2. **Firebase Authentication Domain Allowlist**:
   - In **Firebase Console → Authentication → Settings → Authorized domains**, add your deployed production hostname (for example `your-app.netlify.app` or `portal.yourhospital.org`) so Google Sign-In works on the live domain.
   - Deploy Firestore security rules if you update `firestore.rules`: `firebase deploy --only firestore:rules`.

---

## 2. Option A — Deploy Full-Stack to Netlify (Recommended for Netlify)

`netlify.toml` and `netlify/functions/api.ts` are pre-configured so both the React SPA (`dist/`) and the Express `/api/*` backend run together on Netlify:

1. Connect your repository in **Netlify → Add new site → Import an existing project** (or run `netlify deploy --prod`).
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
2. Set these **Site Environment Variables** in Netlify:
   - `DATABASE_URL` = your PostgreSQL connection string (e.g. Neon/Supabase/Cloud SQL URI with `?sslmode=require`)
   - `FIREBASE_PROJECT_ID` = `peaceful-binder-x6t0w` (or your Firebase project ID)
   - `APP_URL` = `https://your-site-name.netlify.app`
3. Verify `https://your-site-name.netlify.app/api/health` returns `{"status":"ok","database":"connected","runtime":"netlify-functions"}`.

### Option A2 — Static Frontend on Netlify + External API Backend
If you host the Express backend separately (e.g. on Render, Railway, or Cloud Run):
1. Set `VITE_API_BASE_URL=https://api.your-domain.com` in Netlify's build environment variables.
2. On the backend host, set `ALLOWED_ORIGINS=https://your-site-name.netlify.app` (comma-separated for multiple domains).

---

## 3. Option B — Deploy to Render, Railway, Fly.io, or Cloud Run

### Node.js Service (`render.yaml` included)
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**: `NODE_ENV=production`, `PORT=3000`, `DATABASE_URL` (or `SQL_HOST`/`SQL_PORT`/`SQL_USER`/`SQL_PASSWORD`/`SQL_DB_NAME`), `FIREBASE_PROJECT_ID`, `APP_URL`.

### Docker Container (`Dockerfile` included)
```bash
docker build -t nva-digital-health .
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgres://..." \
  -e FIREBASE_PROJECT_ID="peaceful-binder-x6t0w" \
  nva-digital-health
```

---

## 4. Option C — Deploy to Vercel (`vercel.json` + `api/index.ts` included)

1. Import the repository in Vercel.
2. Add `DATABASE_URL`, `FIREBASE_PROJECT_ID`, and `APP_URL` in Project Settings → Environment Variables.
3. Vercel automatically deploys `dist/` and routes `/api/*` through `api/index.ts`.
