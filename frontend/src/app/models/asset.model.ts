/** Supported asset types */
export type AssetType = 'stock' | 'crypto';

/** A single tradeable asset (stock or cryptocurrency) */
export interface Asset {
  /** CoinGecko coin id for crypto (e.g. 'bitcoin'), or ticker for stocks (e.g. 'INTC') */
  id: string;
  /** Display symbol, e.g. 'BTC', 'INTC' */
  ticker: string;
  /** Human-readable name, e.g. 'Bitcoin', 'Intel' */
  name: string;
  /** Whether this is a stock or a crypto coin */
  type: AssetType;
  /** Default display currency — crypto → EUR, stocks → USD */
  defaultCurrency: 'USD' | 'EUR' | 'UAH';
}

/** One OHLCV candle bar returned by the backend */
export interface OhlcBar {
  time: string;   // ISO date string 'YYYY-MM-DD'
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** Full chart data payload returned by the backend */
export interface ChartData {
  ticker: string;
  name?: string;
  currency: string;
  currentPrice: number;
  changePercent: number;
  source: 'alphavantage' | 'yahoo' | 'coingecko';
  /** true when the primary data source failed and a fallback was used */
  fallbackTriggered: boolean;
  fallbackReason: string | null;
  prices: OhlcBar[];
}

/** Catalog entry used in the asset search modal */
export interface AssetCatalogEntry {
  id: string;
  ticker: string;
  name: string;
  type: AssetType;
  defaultCurrency: 'USD' | 'EUR' | 'UAH';
}

/** Hardcoded list of well-known assets for instant search results */
export const KNOWN_ASSETS: AssetCatalogEntry[] = [
  // ── Crypto ──────────────────────────────────────────────────────────────
  { id: 'bitcoin',       ticker: 'BTC',   name: 'Bitcoin',             type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'ethereum',      ticker: 'ETH',   name: 'Ethereum',            type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'solana',        ticker: 'SOL',   name: 'Solana',              type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'binancecoin',   ticker: 'BNB',   name: 'BNB',                 type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'ripple',        ticker: 'XRP',   name: 'XRP',                 type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'cardano',       ticker: 'ADA',   name: 'Cardano',             type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'dogecoin',      ticker: 'DOGE',  name: 'Dogecoin',            type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'polkadot',      ticker: 'DOT',   name: 'Polkadot',            type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'avalanche-2',   ticker: 'AVAX',  name: 'Avalanche',           type: 'crypto', defaultCurrency: 'EUR' },
  { id: 'chainlink',     ticker: 'LINK',  name: 'Chainlink',           type: 'crypto', defaultCurrency: 'EUR' },
  // ── US Stocks (NASDAQ / NYSE) ────────────────────────────────────────────
  { id: 'AAPL',  ticker: 'AAPL',  name: 'Apple Inc.',                  type: 'stock', defaultCurrency: 'USD' },
  { id: 'MSFT',  ticker: 'MSFT',  name: 'Microsoft',                   type: 'stock', defaultCurrency: 'USD' },
  { id: 'NVDA',  ticker: 'NVDA',  name: 'NVIDIA',                      type: 'stock', defaultCurrency: 'USD' },
  { id: 'GOOGL', ticker: 'GOOGL', name: 'Alphabet (Google)',            type: 'stock', defaultCurrency: 'USD' },
  { id: 'META',  ticker: 'META',  name: 'Meta Platforms',              type: 'stock', defaultCurrency: 'USD' },
  { id: 'AMZN',  ticker: 'AMZN',  name: 'Amazon',                      type: 'stock', defaultCurrency: 'USD' },
  { id: 'TSLA',  ticker: 'TSLA',  name: 'Tesla',                       type: 'stock', defaultCurrency: 'USD' },
  { id: 'INTC',  ticker: 'INTC',  name: 'Intel',                       type: 'stock', defaultCurrency: 'USD' },
  { id: 'MU',    ticker: 'MU',    name: 'Micron Technology',           type: 'stock', defaultCurrency: 'USD' },
  { id: 'AVGO',  ticker: 'AVGO',  name: 'Broadcom',                    type: 'stock', defaultCurrency: 'USD' },
  { id: 'SNOW',  ticker: 'SNOW',  name: 'Snowflake',                   type: 'stock', defaultCurrency: 'USD' },
  { id: 'EQIX',  ticker: 'EQIX',  name: 'Equinix',                     type: 'stock', defaultCurrency: 'USD' },
  { id: 'CEG',   ticker: 'CEG',   name: 'Constellation Energy',        type: 'stock', defaultCurrency: 'USD' },
  { id: 'ANET',  ticker: 'ANET',  name: 'Arista Networks',             type: 'stock', defaultCurrency: 'USD' },
  { id: 'CSCO',  ticker: 'CSCO',  name: 'Cisco Systems',               type: 'stock', defaultCurrency: 'USD' },
  { id: 'AMD',   ticker: 'AMD',   name: 'Advanced Micro Devices',      type: 'stock', defaultCurrency: 'USD' },
  { id: 'QCOM',  ticker: 'QCOM',  name: 'Qualcomm',                    type: 'stock', defaultCurrency: 'USD' },
  { id: 'NFLX',  ticker: 'NFLX',  name: 'Netflix',                     type: 'stock', defaultCurrency: 'USD' },
  { id: 'CRM',   ticker: 'CRM',   name: 'Salesforce',                  type: 'stock', defaultCurrency: 'USD' },
  { id: 'ORCL',  ticker: 'ORCL',  name: 'Oracle',                      type: 'stock', defaultCurrency: 'USD' },
];
