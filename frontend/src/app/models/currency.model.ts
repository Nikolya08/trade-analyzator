/** Supported global currencies */
export type Currency = 'USD' | 'EUR' | 'UAH';

/** Exchange rate payload from the backend /api/rates route */
export interface CurrencyRate {
  base: Currency;
  date: string;
  rates: Record<string, number>;
  source: 'frankfurter' | 'exchangerate-api';
  /** true when the primary rates source failed and fallback was used */
  fallbackTriggered: boolean;
  fallbackReason: string | null;
}
