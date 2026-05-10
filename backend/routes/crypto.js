/**
 * Route: GET /api/crypto/:id
 *
 * Query params:
 *   interval  — '1D' | '1W' | '1M' | '3M' | '1Y'  (default: '1M')
 *   currency  — 'usd' | 'eur' | 'uah'              (default: 'eur')
 *
 * Data source: CoinGecko public API (free, no API key required)
 *   /coins/{id}/market_chart?vs_currency={currency}&days={days}
 *
 * Response shape:
 *   {
 *     id, ticker, name, currentPrice, changePercent, currency, source,
 *     prices: [{ time, open, high, low, close, volume }]
 *   }
 */

const express = require('express');
const fetch = require('node-fetch');
const NodeCache = require('node-cache');

const router = express.Router();
const cache = new NodeCache({ stdTTL: 300 }); // 5-minute TTL

// ── Interval → CoinGecko days mapping ────────────────────────────────────────
const DAYS_MAP = { '1D': '1', '1W': '7', '1M': '30', '3M': '90', '1Y': '365' };

// CoinGecko returns OHLC for intervals ≥ 7 days; use market_chart for price+volume
async function fetchCoinGecko(coinId, interval, currency) {
  const days = DAYS_MAP[interval];

  // Use OHLC endpoint for candle data (available for 1, 7, 14, 30, 90, 180, 365 days)
  const ohlcDays = { '1D': '1', '1W': '7', '1M': '30', '3M': '90', '1Y': '365' }[interval];
  const ohlcUrl  = `https://api.coingecko.com/api/v3/coins/${coinId}/ohlc?vs_currency=${currency}&days=${ohlcDays}`;

  // Volume comes from market_chart
  const chartUrl =
    `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart` +
    `?vs_currency=${currency}&days=${days}&interval=${days === '1' ? 'hourly' : 'daily'}`;

  const [ohlcRes, chartRes] = await Promise.all([fetch(ohlcUrl), fetch(chartUrl)]);

  if (!ohlcRes.ok)  throw new Error(`CoinGecko OHLC HTTP ${ohlcRes.status}`);
  if (!chartRes.ok) throw new Error(`CoinGecko chart HTTP ${chartRes.status}`);

  const ohlcData  = await ohlcRes.json();
  const chartData = await chartRes.json();

  if (!Array.isArray(ohlcData) || ohlcData.length === 0) {
    throw new Error('CoinGecko: empty OHLC data');
  }

  // Build volume lookup map: date-string → volume
  const volumeMap = new Map();
  (chartData.total_volumes || []).forEach(([ts, vol]) => {
    const date = new Date(ts).toISOString().split('T')[0];
    volumeMap.set(date, (volumeMap.get(date) || 0) + vol);
  });

  // Map OHLC rows → unified candle format
  // CoinGecko OHLC: [timestamp_ms, open, high, low, close]
  const prices = ohlcData.map(([ts, open, high, low, close]) => {
    const date = new Date(ts).toISOString().split('T')[0];
    return {
      time:   date,
      open:   parseFloat(open.toFixed(6)),
      high:   parseFloat(high.toFixed(6)),
      low:    parseFloat(low.toFixed(6)),
      close:  parseFloat(close.toFixed(6)),
      volume: Math.round(volumeMap.get(date) || 0),
    };
  });

  // Deduplicate by date (keep last entry per day)
  const dedupedMap = new Map();
  prices.forEach((p) => dedupedMap.set(p.time, p));
  const deduped = Array.from(dedupedMap.values()).sort((a, b) =>
    a.time < b.time ? -1 : 1
  );

  const currentPrice  = deduped[deduped.length - 1].close;
  const firstPrice    = deduped[0].open;
  const changePercent = ((currentPrice - firstPrice) / firstPrice) * 100;

  // Fetch coin metadata for ticker/name
  const metaRes  = await fetch(`https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`);
  const metaJson = metaRes.ok ? await metaRes.json() : {};

  return {
    id:      coinId,
    ticker:  (metaJson.symbol || coinId).toUpperCase(),
    name:    metaJson.name || coinId,
    currentPrice,
    changePercent,
    prices:  deduped,
  };
}

// ── Route handler ─────────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  const coinId   = req.params.id.toLowerCase();
  const interval = req.query.interval || '1M';
  const currency = (req.query.currency || 'eur').toLowerCase();

  if (!['1D', '1W', '1M', '3M', '1Y'].includes(interval)) {
    return res.status(400).json({ error: `Invalid interval: ${interval}` });
  }
  if (!['usd', 'eur', 'uah'].includes(currency)) {
    return res.status(400).json({ error: `Invalid currency: ${currency}` });
  }

  const cacheKey = `crypto:${coinId}:${interval}:${currency}`;
  const cached   = cache.get(cacheKey);
  if (cached) return res.json(cached);

  try {
    const data = await fetchCoinGecko(coinId, interval, currency);
    const payload = {
      ...data,
      currency: currency.toUpperCase(),
      source:   'coingecko',
      changePercent: parseFloat(data.changePercent.toFixed(2)),
      currentPrice:  parseFloat(data.currentPrice.toFixed(6)),
    };

    cache.set(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    console.error(`[Crypto] Failed for ${coinId}:`, err.message);
    res.status(502).json({ error: 'Failed to fetch crypto data', detail: err.message });
  }
});

module.exports = router;
