/**
 * Route: GET /api/rates
 *
 * Query params:
 *   base — 'USD' | 'EUR' | 'UAH'  (default: 'USD')
 *
 * Data source priority:
 *   1. frankfurter.app  — FREE, no API key, no signup required
 *   2. exchangerate-api.com — FREE tier 1500 req/month (requires free key)
 *
 * The frontend receives a `fallbackTriggered` flag when source #2 is used,
 * allowing the UI to show an informational notification to the user.
 *
 * Response shape:
 *   {
 *     base, date, rates: { EUR, USD, UAH, ... },
 *     source: 'frankfurter' | 'exchangerate-api',
 *     fallbackTriggered: boolean,
 *     fallbackReason: string | null
 *   }
 */

const express = require('express');
const fetch = require('node-fetch');
const NodeCache = require('node-cache');

const router = express.Router();
const cache = new NodeCache({ stdTTL: 3600 }); // 1-hour TTL (rates change slowly)

// ── Frankfurter.app fetch (primary, keyless) ──────────────────────────────────
async function fetchFrankfurter(base) {
  const url = `https://api.frankfurter.app/latest?from=${base}`;
  const res  = await fetch(url);
  if (!res.ok) throw new Error(`Frankfurter HTTP ${res.status}`);
  const json = await res.json();
  if (!json.rates) throw new Error('Frankfurter: unexpected response shape');

  // Frankfurter does not include the base currency itself — add it
  return {
    base: json.base,
    date: json.date,
    rates: { ...json.rates, [json.base]: 1 },
    source: 'frankfurter',
  };
}

// ── ExchangeRate-API fetch (fallback, free key required) ──────────────────────
async function fetchExchangeRateApi(base) {
  const key = process.env.EXCHANGE_RATE_API_KEY;
  if (!key) throw new Error('No EXCHANGE_RATE_API_KEY configured');
  const url = `https://v6.exchangerate-api.com/v6/${key}/latest/${base}`;
  const res  = await fetch(url);
  if (!res.ok) throw new Error(`ExchangeRate-API HTTP ${res.status}`);
  const json = await res.json();
  if (json.result !== 'success') throw new Error(`ExchangeRate-API error: ${json['error-type']}`);

  return {
    base: json.base_code,
    date: json.time_last_update_utc?.split(' ').slice(0, 4).join(' ') || new Date().toISOString(),
    rates: json.conversion_rates,
    source: 'exchangerate-api',
  };
}

// ── Route handler ─────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  const base = (req.query.base || 'USD').toUpperCase();

  if (!['USD', 'EUR', 'UAH'].includes(base)) {
    return res.status(400).json({ error: `Invalid base currency: ${base}` });
  }

  const cacheKey = `rates:${base}`;
  const cached   = cache.get(cacheKey);
  if (cached) return res.json(cached);

  let data;
  let fallbackTriggered = false;

  try {
    data = await fetchFrankfurter(base);
  } catch (primaryErr) {
    console.warn(`[Rates] Frankfurter failed: ${primaryErr.message} → trying ExchangeRate-API`);
    try {
      data = await fetchExchangeRateApi(base);
      fallbackTriggered = true;
    } catch (fallbackErr) {
      console.error('[Rates] All rate sources failed:', fallbackErr.message);
      return res.status(502).json({
        error:  'Failed to fetch exchange rates',
        detail: fallbackErr.message,
      });
    }
  }

  const payload = {
    ...data,
    fallbackTriggered,       // ← Angular reads this to show a notification
    fallbackReason: fallbackTriggered
      ? 'frankfurter.app unavailable — using exchangerate-api.com as backup'
      : null,
  };

  cache.set(cacheKey, payload);
  res.json(payload);
});

module.exports = router;
