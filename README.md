# Trade Analyzator — Stock & Crypto Dashboard

> A personal dashboard to monitor up to **10 stocks and crypto charts simultaneously** — real-time prices, candlestick charts, currency conversion, and drag-and-drop layout.

![Angular](https://img.shields.io/badge/Angular-20-red?logo=angular)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-green?logo=nodedotjs)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## ✨ Features

- **10 simultaneous chart panels** — stocks (NASDAQ) and crypto side by side
- **Candlestick charts** powered by [TradingView lightweight-charts v5](https://github.com/tradingview/lightweight-charts)
- **Intervals**: 1D · 1W · 1M · 3M · 1Y per panel
- **Volume histogram** overlaid on each chart
- **Currency toggle**: USD / EUR / UAH — real-time conversion
- **Drag-and-drop** panel reordering (Angular CDK)
- **Asset search modal** — add/remove panels from a 30-asset catalog
- **Data source fallbacks** with in-app toast notifications:
  - Stocks: Alpha Vantage → Yahoo Finance (on quota exceeded)
  - Currency rates: Frankfurter (keyless) → ExchangeRate-API
- **localStorage persistence** — layout survives page refresh
- **Responsive grid**: 1 col → 2 col → 3 col → 4 col

---

## 📋 Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| **Node.js** | ≥ 18.0 | [nodejs.org](https://nodejs.org) |
| **npm** | ≥ 9.0 | bundled with Node.js |
| **Angular CLI** | 20.x | `npm install -g @angular/cli@20` |
| **Alpha Vantage key** | free | [Get free key →](https://www.alphavantage.co/support/#api-key) — 25 req/day |

> **Currency rates** use [frankfurter.app](https://www.frankfurter.app) by default — **no key required**.

---

## 🗂 Project Structure

```
trade-scaner/
├── README.md
├── .gitignore
├── docs/                        ← Angular production build (served by GitHub Pages)
│
├── backend/
│   ├── server.js                ← Express entry point
│   ├── package.json
│   ├── .env.example             ← copy to .env and fill in your keys
│   └── routes/
│       ├── stock.js             ← GET /api/stock/:ticker  (Alpha Vantage → Yahoo Finance)
│       ├── crypto.js            ← GET /api/crypto/:id    (CoinGecko, no key)
│       └── rates.js             ← GET /api/rates         (Frankfurter → ExchangeRate-API)
│
└── frontend/
    ├── angular.json             ← outputPath: ../docs, baseHref: /trade-analyzator/
    ├── package.json
    └── src/
        ├── styles.css           ← global design system (dark glassmorphism)
        ├── environments/
        │   ├── environment.ts           ← dev  → http://localhost:3000
        │   └── environment.prod.ts      ← prod → YOUR_BACKEND_URL
        └── app/
            ├── models/          ← Asset, Panel, Currency interfaces + KNOWN_ASSETS catalog
            ├── services/        ← AssetService, CurrencyService, LayoutService, NotificationService
            └── components/
                ├── dashboard/           ← CSS Grid + CDK DragDrop
                ├── chart-panel/         ← lightweight-charts integration
                ├── asset-search-modal/  ← debounced search overlay
                └── currency-toggle/     ← USD / EUR / UAH switcher
```

---

## 🚀 Local Development Setup

### 1 · Clone the repository

```bash
git clone https://github.com/Nikolya08/trade-analyzator.git
cd trade-analyzator
```

### 2 · Set up the backend

```bash
cd backend

# Copy the example env file and fill in your Alpha Vantage key
cp .env.example .env
# Open .env and set:  ALPHA_VANTAGE_KEY=YOUR_KEY_HERE

npm install
npm start
# ✅ Backend running at http://localhost:3000
# Test: http://localhost:3000/health
```

### 3 · Set up the frontend

Open a **second terminal**:

```bash
cd frontend
npm install
npm start
# ✅ Frontend running at http://localhost:4200
```

The development `environment.ts` already points to `http://localhost:3000` — no changes needed.

### 4 · Verify everything works

| Endpoint | Expected result |
|----------|----------------|
| `http://localhost:3000/health` | `{"status":"ok", ...}` |
| `http://localhost:3000/api/stock/AAPL?interval=1M` | JSON with `prices` array |
| `http://localhost:3000/api/crypto/bitcoin?interval=1M&currency=eur` | JSON with `prices` array |
| `http://localhost:3000/api/rates?base=USD` | JSON with `rates` object |
| `http://localhost:4200` | Dashboard with 10 default panels |

---

## 🔑 Getting an Alpha Vantage API Key

1. Go to [alphavantage.co/support/#api-key](https://www.alphavantage.co/support/#api-key)
2. Enter your email — the key is sent instantly (free, no credit card)
3. Open `backend/.env` and set `ALPHA_VANTAGE_KEY=your_key_here`
4. Restart the backend: `npm start`

> **Free tier limit**: 25 requests / day.  
> The backend caches all responses for **5 minutes**, so normal usage stays well within the limit.  
> If the quota is exceeded, the backend automatically switches to **Yahoo Finance** and the dashboard shows a notification toast.

---

## 🌐 GitHub Pages Deployment (frontend)

The Angular build is configured to output directly to the `/docs` folder in the repo root, which GitHub Pages can serve.

### Step 1 — Build for production

```bash
cd frontend
npm run build:prod
# Output: D:\MyProgs\trade-scaner\docs\
```

### Step 2 — Commit and push the build

```bash
cd ..
git add docs/
git commit -m "deploy: update GitHub Pages build"
git push origin main
```

### Step 3 — Enable GitHub Pages

1. Go to your repository on GitHub
2. Click **Settings** → **Pages** (left sidebar)
3. Under **Source**, select:
   - Branch: **`main`**
   - Folder: **`/docs`**
4. Click **Save**
5. Wait ~1 minute → your site is live at:  
   `https://Nikolya08.github.io/trade-analyzator/`

> **Important**: After deploying the backend (Railway or Render), update  
> `frontend/src/environments/environment.prod.ts` → `apiUrl: 'YOUR_BACKEND_URL'`  
> then rebuild and push again.

---

## 🚂 Railway Deployment (backend)

Railway offers **$5 free credit / month** (≈ 500 server hours). Auto-deploys on every `git push`.

### Step 1 — Create an account
1. Go to [railway.app](https://railway.app)
2. Click **Login** → **Login with GitHub** — authorize Railway

### Step 2 — Create a new project
1. Click **New Project**
2. Choose **Deploy from GitHub repo**
3. Select your repository: `trade-analyzator`
4. Click **Deploy Now**

### Step 3 — Set the root directory
1. Click your service → **Settings** tab
2. Under **Source**, set **Root Directory** = `backend`
3. Railway will restart and detect `package.json` automatically

### Step 4 — Add environment variables
Go to your service → **Variables** tab → add these:

| Variable | Value |
|----------|-------|
| `PORT` | `3000` |
| `ALPHA_VANTAGE_KEY` | your key from alphavantage.co |
| `ALLOWED_ORIGIN` | `https://Nikolya08.github.io` |
| `EXCHANGE_RATE_API_KEY` | *(optional)* your key from exchangerate-api.com |
| `FORCE_YAHOO_FINANCE` | `false` |

### Step 5 — Get your backend URL
1. Go to your service → **Settings** → **Networking** → **Generate Domain**
2. Copy the URL (looks like `https://trade-analyzator-backend-production.up.railway.app`)

### Step 6 — Update the frontend
Open `frontend/src/environments/environment.prod.ts`:
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://trade-analyzator-backend-production.up.railway.app', // ← paste here
};
```

Then rebuild and push:
```bash
cd frontend && npm run build:prod
cd .. && git add docs/ frontend/src/environments/environment.prod.ts
git commit -m "config: set Railway backend URL"
git push origin main
```

### Step 7 — Redeploy after code changes
Just push to GitHub — Railway deploys automatically:
```bash
git push origin main
```

> **Free tier limits**: $5 credit/month. Service sleeps after inactivity but wakes quickly.

---

## 🎨 Render Deployment (backend)

Render offers **750 free hours / month**. Note: free services **spin down after 15 min of inactivity** (cold start ~30 seconds on first request).

### Step 1 — Create an account
1. Go to [render.com](https://render.com)
2. Click **Get Started for Free** → **Continue with GitHub** — authorize Render

### Step 2 — Create a Web Service
1. Click **New +** → **Web Service**
2. Connect your GitHub account if prompted
3. Find and select `trade-analyzator` → click **Connect**

### Step 3 — Configure the service
Fill in the form:

| Field | Value |
|-------|-------|
| **Name** | `trade-analyzator-backend` |
| **Region** | closest to you (e.g. Frankfurt) |
| **Branch** | `main` |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |
| **Instance Type** | `Free` |

### Step 4 — Add environment variables
Scroll down to **Environment Variables** → add the same variables as Railway (see table above).

### Step 5 — Deploy
Click **Create Web Service**. The first deploy takes ~2 minutes.

### Step 6 — Get your backend URL
After deploy, your URL appears at the top of the service page:  
`https://trade-analyzator-backend.onrender.com`

Paste it into `environment.prod.ts` and rebuild (same steps as Railway Step 6).

### Step 7 — Redeploy after code changes
```bash
git push origin main
# Render detects the push and redeploys automatically
```

> **Free tier limits**: 750 hours/month (enough for ~25 days). Spins down after 15 min idle.  
> **Recommendation**: Render is more stable for hobby projects. Railway credit can run out faster.

---

## 🎛 How to Change Default Assets

### Change the 10 pre-loaded panels

Edit `frontend/src/app/services/layout.service.ts` — the `buildDefaultPanels()` function:

```typescript
const defaults = [
  { id: 'bitcoin',  interval: '1M', currency: 'EUR' },  // crypto: use CoinGecko id
  { id: 'ethereum', interval: '1M', currency: 'EUR' },
  { id: 'NVDA',     interval: '1M', currency: 'USD' },  // stock: use ticker symbol
  // ... up to 10 entries
];
```

The `id` must match an entry in `KNOWN_ASSETS` (see below).

### Add new assets to the search catalog

Edit `frontend/src/app/models/asset.model.ts` — the `KNOWN_ASSETS` array:

```typescript
// Add a stock:
{ id: 'NVDA', ticker: 'NVDA', name: 'NVIDIA', type: 'stock', defaultCurrency: 'USD' },

// Add a crypto (use the CoinGecko coin id):
{ id: 'solana', ticker: 'SOL', name: 'Solana', type: 'crypto', defaultCurrency: 'EUR' },
```

> **Finding CoinGecko IDs**: go to [coingecko.com](https://www.coingecko.com), open any coin page, and copy the last segment of the URL (e.g. `https://coingecko.com/en/coins/`**`solana`**).

---

## 📡 Data Flow

```
Browser (Angular) ──→ Backend (Express) ──→ Alpha Vantage  (stocks, primary)
                                       ──→ Yahoo Finance   (stocks, fallback)
                                       ──→ CoinGecko       (crypto, no key needed)
                                       ──→ Frankfurter     (currency rates, no key)
                                       ──→ ExchangeRate-API (rates, fallback)
```

All external API responses are **cached for 5 minutes** (rates: 1 hour) to stay within free tier limits.

---

## 🔧 Available Scripts

### Backend (`backend/`)

| Command | Description |
|---------|-------------|
| `npm start` | Start the server with Node.js |
| `npm run dev` | Start with nodemon (auto-restart on file change) |

### Frontend (`frontend/`)

| Command | Description |
|---------|-------------|
| `npm start` | Serve locally at `http://localhost:4200` |
| `npm run build:prod` | Production build → `/docs` (for GitHub Pages) |
| `npm test` | Run unit tests |

---

## 🛡 Security Notes

- **Never commit `.env`** — it is in `.gitignore`
- Only `.env.example` (with placeholder values) is committed
- If a real key was accidentally pushed, **revoke it immediately** and generate a new one:
  - Alpha Vantage: [alphavantage.co/support/#api-key](https://www.alphavantage.co/support/#api-key)
- In production, set `ALLOWED_ORIGIN` to your GitHub Pages URL to restrict CORS

---

## 📄 License

MIT — free to use, modify, and distribute.
