/**
 * Route: GET /api/stock/:ticker
 *
 * Query params:
 *   interval  — '1D' | '1W' | '1M' | '3M' | '1Y'  (default: '1M')
 *
 * Data source priority:
 *   1. Alpha Vantage (primary)  — 25 req/day free tier
 *   2. Yahoo Finance (fallback) — triggered when Alpha Vantage returns a
 *      rate-limit note OR when FORCE_YAHOO_FINANCE=true
 *
 * Response shape:
 *   {
 *     ticker, currentPrice, changePercent, currency,
 *     source: 'alphavantage' | 'yahoo',
 *     fallbackTriggered: boolean,  ← frontend reads this to show the toast
 *     prices: [{ time, open, high, low, close, volume }]
 *   }
 */

const express = require('express');
const fetch = require('node-fetch');
const NodeCache = require('node-cache');

const router = express.Router();
const cache = new NodeCache({ stdTTL: 300 }); // 5-minute TTL

// ── Interval → Alpha Vantage function mapping ─────────────────────────────────
const AV_FUNCTION = {
  '1D': 'TIME_SERIES_DAILY',
  '1W': 'TIME_SERIES_WEEKLY',
  '1M': 'TIME_SERIES_DAILY',   // last 30 daily bars
  '3M': 'TIME_SERIES_DAILY',   // last 90 daily bars
  '1Y': 'TIME_SERIES_MONTHLY',
};

// How many bars to return per interval
const BAR_COUNT = { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '1Y': 12 };

// ── Alpha Vantage fetch ───────────────────────────────────────────────────────
async function fetchAlphaVantage(ticker, interval) {
  const fn = AV_FUNCTION[interval];
  const outputsize = ['1M', '3M'].includes(interval) ? 'compact' : 'compact';
  const url =
    `https://www.alphavantage.co/query?function=${fn}` +
    `&symbol=${ticker}&outputsize=${outputsize}` +
    `&apikey=${process.env.ALPHA_VANTAGE_KEY}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Alpha Vantage HTTP ${res.status}`);
  const json = await res.json();

  // Detect rate-limit or error note from Alpha Vantage
  if (json['Note'] || json['Information'] || json['Error Message']) {
    const msg = json['Note'] || json['Information'] || json['Error Message'];
    throw new Error(`AlphaVantage quota: ${msg}`);
  }

  // Parse time series
  const seriesKey = Object.keys(json).find((k) => k.startsWith('Time Series'));
  if (!seriesKey) throw new Error('Unexpected Alpha Vantage response shape');

  const series = json[seriesKey];
  const dates = Object.keys(series).sort().reverse().slice(0, BAR_COUNT[interval]);

  const prices = dates.reverse().map((date) => ({
    time: date,
    open:   parseFloat(series[date]['1. open']),
    high:   parseFloat(series[date]['2. high']),
    low:    parseFloat(series[date]['3. low']),
    close:  parseFloat(series[date]['4. close']),
    volume: parseInt(series[date]['5. volume'] || series[date]['6. volume'] || '0', 10),
  }));

  const currentPrice = prices[prices.length - 1].close;
  const firstPrice   = prices[0].open;
  const changePercent = ((currentPrice - firstPrice) / firstPrice) * 100;

  return { prices, currentPrice, changePercent, source: 'alphavantage' };
}

// ── Yahoo Finance fetch ───────────────────────────────────────────────────────
const YF_RANGE = { '1D': '5d', '1W': '1mo', '1M': '1mo', '3M': '3mo', '1Y': '1y' };
const YF_INTERVAL = { '1D': '1d', '1W': '1d', '1M': '1d', '3M': '1d', '1Y': '1mo' };

async function fetchYahooFinance(ticker, interval) {
  const range    = YF_RANGE[interval];
  const yInterval = YF_INTERVAL[interval];
  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}` +
    `?range=${range}&interval=${yInterval}&includePrePost=false`;

  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`Yahoo Finance HTTP ${res.status}`);
  const json = await res.json();

  const result = json?.chart?.result?.[0];
  if (!result) throw new Error('Yahoo Finance: empty result');

  const { timestamp, indicators } = result;
  const quote = indicators.quote[0];

  const prices = timestamp
    .map((ts, i) => ({
      time:   new Date(ts * 1000).toISOString().split('T')[0],
      open:   parseFloat((quote.open[i]   || 0).toFixed(4)),
      high:   parseFloat((quote.high[i]   || 0).toFixed(4)),
      low:    parseFloat((quote.low[i]    || 0).toFixed(4)),
      close:  parseFloat((quote.close[i]  || 0).toFixed(4)),
      volume: quote.volume[i] || 0,
    }))
    .filter((b) => b.close > 0);

  const currentPrice  = prices[prices.length - 1].close;
  const firstPrice    = prices[0].open;
  const changePercent = ((currentPrice - firstPrice) / firstPrice) * 100;

  return { prices, currentPrice, changePercent, source: 'yahoo' };
}

// ── Route handler ─────────────────────────────────────────────────────────────
router.get('/:ticker', async (req, res) => {
  const ticker   = req.params.ticker.toUpperCase();
  const interval = req.query.interval || '1M';

  if (!['1D', '1W', '1M', '3M', '1Y'].includes(interval)) {
    return res.status(400).json({ error: `Invalid interval: ${interval}` });
  }

  const cacheKey = `stock:${ticker}:${interval}`;
  const cached   = cache.get(cacheKey);
  if (cached) return res.json(cached);

  const forceYahoo = process.env.FORCE_YAHOO_FINANCE === 'true';
  let data;
  let fallbackTriggered = false;

  try {
    if (forceYahoo) {
      data = await fetchYahooFinance(ticker, interval);
    } else {
      try {
        data = await fetchAlphaVantage(ticker, interval);
      } catch (avErr) {
        console.warn(`[Stock] Alpha Vantage failed for ${ticker}: ${avErr.message} → switching to Yahoo Finance`);
        data = await fetchYahooFinance(ticker, interval);
        fallbackTriggered = true;
      }
    }
  } catch (err) {
    console.error(`[Stock] All sources failed for ${ticker}:`, err.message);
    return res.status(502).json({ error: 'Failed to fetch stock data', detail: err.message });
  }

  const payload = {
    ticker,
    currency: 'USD',
    currentPrice: parseFloat(data.currentPrice.toFixed(4)),
    changePercent: parseFloat(data.changePercent.toFixed(2)),
    source: data.source,
    fallbackTriggered,      // ← Angular reads this flag to show notification toast
    fallbackReason: fallbackTriggered
      ? 'Alpha Vantage daily quota exceeded — switched to Yahoo Finance'
      : null,
    prices: data.prices,
  };

  cache.set(cacheKey, payload);
  res.json(payload);
});

module.exports = router;
