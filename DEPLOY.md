# Flovix Deployment Guide

## Prerequisites
- Supabase project created ✅
- Upstash Redis created ✅
- Google Cloud project for Vertex AI
- Shopify Partners account with app created
- Gmail account with App Password

---

## Step 1: Run Supabase SQL Migration

1. Go to: https://supabase.com/dashboard/project/rmtcwpdykecoviuqrsun/sql
2. Click **New Query**
3. Paste the contents of `backend/prisma/migrations/init.sql`
4. Click **Run**

---

## Step 2: Get Vertex AI Service Account

1. Go to [GCP Console](https://console.cloud.google.com) → Project `flovix_ai`
2. Enable Vertex AI API: `gcloud services enable aiplatform.googleapis.com`
3. Create service account:
   ```bash
   gcloud iam service-accounts create flovix-ai \
     --display-name="Flovix AI Service Account"
   gcloud projects add-iam-policy-binding flovix_ai \
     --member="serviceAccount:flovix-ai@flovix_ai.iam.gserviceaccount.com" \
     --role="roles/aiplatform.user"
   gcloud iam service-accounts keys create backend/vertex-ai-service-account.json \
     --iam-account=flovix-ai@flovix_ai.iam.gserviceaccount.com
   ```
4. This replaces the placeholder `backend/vertex-ai-service-account.json`

---

## Step 3: Deploy Backend to Google Cloud Run

```bash
cd backend

# Build and push image
gcloud builds submit --tag gcr.io/flovix_ai/flovix-backend

# Deploy to Cloud Run
gcloud run deploy flovix-backend \
  --image gcr.io/flovix_ai/flovix-backend \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --memory 512Mi \
  --set-env-vars "NODE_ENV=production" \
  --set-env-vars "DATABASE_URL=your_supabase_postgresql_connection_string" \
  --set-env-vars "REDIS_URL=your_upstash_redis_connection_url" \
  --set-env-vars "SHOPIFY_API_KEY=your_shopify_api_key" \
  --set-env-vars "SHOPIFY_API_SECRET=your_shopify_api_secret" \
  --set-env-vars "SHOPIFY_SCOPES=read_products,read_orders,read_customers,read_analytics,read_inventory,read_script_tags,write_script_tags" \
  --set-env-vars "SHOPIFY_APP_URL=https://your-backend.run.app" \
  --set-env-vars "SHOPIFY_HOST_NAME=your-backend.run.app" \
  --set-env-vars "SHOPIFY_API_VERSION=2024-10" \
  --set-env-vars "JWT_SECRET=your_strong_random_jwt_secret" \
  --set-env-vars "ENCRYPTION_KEY=your_32_character_encryption_key" \
  --set-env-vars "VERTEX_PROJECT_ID=your_gcp_project_id" \
  --set-env-vars "VERTEX_LOCATION=us-central1" \
  --set-env-vars "GOOGLE_APPLICATION_CREDENTIALS=/app/vertex-ai-service-account.json" \
  --set-env-vars "SMTP_HOST=smtp.gmail.com" \
  --set-env-vars "SMTP_PORT=587" \
  --set-env-vars "SMTP_USER=your_smtp_gmail_user" \
  --set-env-vars "SMTP_PASS=your_smtp_app_password" \
  --set-env-vars "SMTP_FROM=Flovix <your_smtp_gmail_user>" \
  --set-env-vars "FRONTEND_URL=https://your-app.vercel.app"
```

**Backend URL:** https://flovixai-746410734174.asia-south1.run.app

---

## Step 4: Deploy Frontend to Vercel

```bash
cd frontend

# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variables in Vercel dashboard:
# NEXT_PUBLIC_API_URL = https://flovixai-746410734174.asia-south1.run.app
# NEXT_PUBLIC_APP_URL = https://your-app.vercel.app
```

---

## Step 5: Configure Shopify App

1. Go to https://partners.shopify.com → Apps → Your App
2. Set **App URL**: `https://flovixai-746410734174.asia-south1.run.app`
3. Set **Allowed redirection URLs**:
   - `https://flovixai-746410734174.asia-south1.run.app/api/auth/shopify/callback`
4. Set **Webhook subscriptions** → Add:
   - Topic: `app/uninstalled`
   - URL: `https://flovixai-746410734174.asia-south1.run.app/webhooks/shopify/app-uninstalled`

---

## Step 6: Install on Shopify Store

```
https://YOUR-STORE.myshopify.com/admin/oauth/authorize?client_id=YOUR_SHOPIFY_API_KEY&scope=read_products,read_orders,read_customers,read_analytics&redirect_uri=https://your-backend.run.app/api/auth/shopify/callback
```

---

## Local Development

```bash
# Terminal 1: Backend
cd backend
npm install
node -e "process.stdin.resume(); require('./src/index.js');"

# Terminal 2: Frontend  
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 → Click "Try with a demo store"

---

## Architecture Summary

```
Shopify Merchant
       ↓
Frontend (Next.js 14 on Vercel)
       ↓
Backend API (Node.js/Express on Cloud Run)
    ↓         ↓           ↓           ↓
Supabase   Upstash    Vertex AI    Gmail
PostgreSQL   Redis     Gemini       SMTP
  (DB)     (Cache)     (AI)       (Email)
```

## All API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/demo-login` | Demo merchant login |
| GET | `/api/auth/me` | Current merchant |
| POST | `/api/auth/plan` | Upgrade/downgrade plan |
| GET | `/api/auth/shopify/install` | Shopify OAuth URL |
| GET | `/api/auth/shopify/callback` | OAuth callback |
| GET | `/api/dashboard/summary` | Full dashboard data |
| POST | `/api/audits/run` | Start AI audit |
| GET | `/api/audits` | List audits |
| GET | `/api/audits/latest/summary` | Latest completed audit |
| GET | `/api/audits/:id` | Audit detail + issues |
| GET | `/api/issues` | List issues (filterable) |
| PATCH | `/api/issues/:id/status` | Update issue status |
| POST | `/api/issues/:id/generate-code` | AI code fix |
| GET | `/api/issues/stats/summary` | Issue statistics |
| GET | `/api/chat/sessions` | Chat history |
| POST | `/api/chat/sessions` | New chat session |
| GET | `/api/chat/sessions/:id/messages` | Session messages |
| POST | `/api/chat/sessions/:id/messages` | Send message |
| POST | `/api/chat/quick` | Quick AI chat |
| GET | `/api/reports` | List reports |
| POST | `/api/reports/generate` | Generate report |
| GET | `/api/reports/:id` | Report detail |
| GET | `/api/competitors` | List competitors |
| POST | `/api/competitors` | Add competitor |
| DELETE | `/api/competitors/:id` | Remove competitor |
| GET | `/api/notifications` | All notifications |
| PATCH | `/api/notifications/:id/read` | Mark read |
| PATCH | `/api/notifications/read-all` | Mark all read |
| GET | `/api/notifications/unread/count` | Unread count |
| GET | `/health` | Health check |
