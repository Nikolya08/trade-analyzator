import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { tap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Currency, CurrencyRate } from '../models/currency.model';
import { NotificationService } from './notification.service';

const LS_KEY_CURRENCY = 'ta_activeCurrency';

@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private readonly http = inject(HttpClient);
  private readonly notify = inject(NotificationService);
  private readonly baseUrl = environment.apiUrl;

  // ── Signals ────────────────────────────────────────────────────────────────
  /** Currently selected global display currency */
  readonly activeCurrency = signal<Currency>(
    (localStorage.getItem(LS_KEY_CURRENCY) as Currency) ?? 'USD'
  );

  /** Latest exchange rates fetched from the backend */
  private readonly _rates = signal<Record<string, number>>({ USD: 1, EUR: 1, UAH: 1 });

  /** Expose rates as read-only */
  readonly rates = computed(() => this._rates());

  /** Whether rates have been loaded at least once */
  readonly ratesLoaded = signal(false);

  constructor() {
    this.loadRates(this.activeCurrency());
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  /** Change the active currency and reload exchange rates */
  setActiveCurrency(currency: Currency): void {
    this.activeCurrency.set(currency);
    localStorage.setItem(LS_KEY_CURRENCY, currency);
    this.loadRates(currency);
  }

  /**
   * Convert a price from one currency to another using the loaded rates.
   * Both currencies must be in the rates map (base = activeCurrency).
   */
  convert(amount: number, from: string, to: string): number {
    const r = this._rates();
    const fromRate = r[from.toUpperCase()] ?? 1;
    const toRate   = r[to.toUpperCase()]   ?? 1;
    // Convert from → base → to
    return (amount / fromRate) * toRate;
  }

  /** Format a price with the correct currency symbol */
  format(amount: number, currency: string): string {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency.toUpperCase(),
        minimumFractionDigits: 2,
        maximumFractionDigits: currency === 'BTC' ? 6 : 2,
      }).format(amount);
    } catch {
      return `${amount.toFixed(2)} ${currency}`;
    }
  }

  // ── Private ────────────────────────────────────────────────────────────────

  private loadRates(base: Currency): void {
    const params = new HttpParams().set('base', base);
    this.http
      .get<CurrencyRate>(`${this.baseUrl}/api/rates`, { params })
      .pipe(
        tap((data) => {
          this._rates.set(data.rates);
          this.ratesLoaded.set(true);

          // Notify user if the rates source fell back to the secondary provider
          if (data.fallbackTriggered && data.fallbackReason) {
            this.notify.info(
              'ℹ️ Currency Rate Source',
              data.fallbackReason,
              {
                label: 'OK, got it',
                action: () => { /* dismiss */ },
              }
            );
          }
        }),
        catchError((err) => {
          console.warn('[CurrencyService] Failed to load rates:', err.message);
          this.notify.warn(
            '⚠️ Currency Rates Unavailable',
            'Using last known rates. Prices may be inaccurate.'
          );
          return of(null);
        })
      )
      .subscribe();
  }
}
