/**
 * Trade Analyzator — Express Backend Server
 * Proxies requests to Alpha Vantage, Yahoo Finance, CoinGecko, and Frankfurter.
 * Caches responses for 5 minutes to stay within free tier limits.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const stockRouter = require('./routes/stock');
const cryptoRouter = require('./routes/crypto');
const ratesRouter = require('./routes/rates');

const app = express();
const PORT = process.env.PORT || 3000;

// ── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigin = process.env.ALLOWED_ORIGIN;
app.use(
  cors({
    origin: allowedOrigin
      ? [allowedOrigin, 'http://localhost:4200']
      : '*',
    methods: ['GET'],
  })
);

// ── Body parser (lightweight — no body needed for GET-only API) ───────────────
app.use(express.json());

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: {
      hasAlphaVantageKey: !!process.env.ALPHA_VANTAGE_KEY,
      hasExchangeRateKey: !!process.env.EXCHANGE_RATE_API_KEY,
      forceYahoo: process.env.FORCE_YAHOO_FINANCE === 'true',
    },
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/stock', stockRouter);
app.use('/api/crypto', cryptoRouter);
app.use('/api/rates', ratesRouter);

// ── 404 fallback ──────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err.message);
  res.status(500).json({ error: 'Internal server error', detail: err.message });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Trade Analyzator backend running on http://localhost:${PORT}`);
  console.log(`   Alpha Vantage key: ${process.env.ALPHA_VANTAGE_KEY ? '✔ set' : '✘ missing'}`);
  console.log(`   Exchange rate key: ${process.env.EXCHANGE_RATE_API_KEY ? '✔ set' : '✘ not set (using frankfurter.app)'}`);
  console.log(`   Yahoo Finance:     ${process.env.FORCE_YAHOO_FINANCE === 'true' ? 'forced primary' : 'fallback only'}`);
});
