# Flovix — AI Growth Studio for Shopify

> AI-powered store auditing, smart assistant, and coding agent for Shopify merchants.

## Quick Start (Local Dev)

### Option 1: Docker (Recommended)
```bash
git clone https://github.com/your-org/flovix.git
cd flovix
cp .env.example .env
docker-compose up --build
```
Open http://localhost:3000

### Option 2: Manual
```bash
# Backend
cd backend
npm install
cp .env.example .env    # Fill in your values
node src/index.js        # Runs on :3001

# Frontend (new terminal)
cd frontend
npm install
cp .env.local.example .env.local
npm run dev              # Runs on :3000
```

## Environment Setup

### Backend `.env`
```env
NODE_ENV=development
PORT=3001
APP_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

DATABASE_URL=file:./data/flovix.db

SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_SCOPES=read_products,write_themes,read_content,read_orders
SHOPIFY_APP_URL=http://localhost:3001

JWT_SECRET=replace_with_strong_random_string_min_32_chars
ENCRYPTION_KEY=replace_with_exactly_32_character_key

VERTEX_PROJECT_ID=your_gcp_project_id
VERTEX_LOCATION=us-central1
```

### Frontend `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Architecture

```
flovix/
├── frontend/           # Next.js 14 App Router
│   ├── app/
│   │   ├── page.tsx               # Landing / marketing
│   │   └── dashboard/
│   │       ├── layout.tsx         # Sidebar nav + auth guard
│   │       ├── page.tsx           # Overview dashboard
│   │       ├── audits/            # Audit list + detail
│   │       ├── issues/            # Issue tracker
│   │       ├── assistant/         # AI chat
│   │       ├── reports/           # Reports
│   │       ├── competitors/       # Competitor intel
│   │       ├── billing/           # Plan management
│   │       ├── settings/          # Account settings
│   │       └── notifications/     # Alerts center
│   ├── lib/api.ts                 # Axios API client
│   └── store/auth.ts              # Zustand auth store
│
└── backend/            # Node.js + Express
    └── src/
        ├── index.js               # Express app entry
        ├── db/index.js            # NeDB embedded database
        ├── middleware/auth.js     # JWT middleware
        ├── services/ai.service.js # AI + audit engine
        └── routes/
            ├── auth.js            # OAuth + JWT
            ├── audits.js          # Audit CRUD
            ├── issues.js          # Issue management
            ├── chat.js            # AI assistant
            └── misc.js            # Reports, competitors, notifications, dashboard
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/demo-login` | Create demo merchant session |
| GET | `/api/auth/me` | Get current merchant |
| POST | `/api/auth/plan` | Upgrade/downgrade plan |
| GET | `/api/dashboard/summary` | Full dashboard data |
| POST | `/api/audits/run` | Run new AI audit |
| GET | `/api/audits` | List all audits |
| GET | `/api/audits/:id` | Audit detail with issues |
| GET | `/api/audits/latest/summary` | Latest audit |
| GET | `/api/issues` | List issues (filterable) |
| PATCH | `/api/issues/:id/status` | Update issue status |
| POST | `/api/issues/:id/generate-code` | Generate code fix |
| GET | `/api/chat/sessions` | Chat history |
| POST | `/api/chat/sessions/:id/messages` | Send message |
| POST | `/api/reports/generate` | Generate report |
| POST | `/api/competitors` | Add competitor |
| GET | `/api/notifications` | Get notifications |

## Deployment

### Frontend → Vercel
```bash
cd frontend
vercel --prod
# Set env vars in Vercel dashboard:
# NEXT_PUBLIC_API_URL=https://your-backend.run.app
```

### Backend → Google Cloud Run
```bash
cd backend
gcloud builds submit --tag gcr.io/PROJECT_ID/flovix-backend
gcloud run deploy flovix-backend \
  --image gcr.io/PROJECT_ID/flovix-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production,JWT_SECRET=xxx,...
```

## Shopify App Setup

1. Create app at [partners.shopify.com](https://partners.shopify.com)
2. Set **App URL**: `https://your-backend.run.app`
3. Set **Redirect URLs**: `https://your-backend.run.app/api/auth/shopify/callback`
4. Copy `SHOPIFY_API_KEY` and `SHOPIFY_API_SECRET` to your `.env`
5. Install on dev store: `https://your-store.myshopify.com/admin/oauth/authorize?client_id=YOUR_KEY&scope=read_products,write_themes&redirect_uri=YOUR_CALLBACK`

## Vertex AI Setup (for production AI)

1. Enable Vertex AI API in GCP Console
2. Create service account with `Vertex AI User` role
3. Download JSON key → `backend/vertex-ai-service-account.json`
4. Set `VERTEX_PROJECT_ID` and `VERTEX_LOCATION` in `.env`

In `ai.service.js`, replace the mock responses with real Vertex AI calls:
```javascript
const { VertexAI } = require('@google-cloud/vertexai');
const vertex = new VertexAI({ project: process.env.VERTEX_PROJECT_ID, location: process.env.VERTEX_LOCATION });
const model = vertex.getGenerativeModel({ model: 'gemini-1.5-pro' });
const result = await model.generateContent(prompt);
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS |
| State | Zustand |
| Charts | Recharts |
| HTTP | Axios |
| Backend | Node.js, Express |
| Database | NeDB (dev) / PostgreSQL + Prisma (prod) |
| AI | Google Vertex AI (Gemini) |
| Auth | Shopify OAuth + JWT |
| Deploy | Vercel (FE) + Cloud Run (BE) |

## License
MIT
