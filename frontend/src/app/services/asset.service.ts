import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, retry, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { ChartData } from '../models/asset.model';
import { Interval } from '../models/panel.model';
import { NotificationService } from './notification.service';

@Injectable({ providedIn: 'root' })
export class AssetService {
  private readonly http = inject(HttpClient);
  private readonly notify = inject(NotificationService);
  private readonly baseUrl = environment.apiUrl;

  /**
   * Fetch OHLCV data for a stock ticker from the backend proxy.
   * The backend uses Alpha Vantage first; falls back to Yahoo Finance
   * automatically. If fallbackTriggered is true, we show a user toast.
   */
  getStockData(ticker: string, interval: Interval): Observable<ChartData> {
    const params = new HttpParams().set('interval', interval);
    return this.http
      .get<ChartData>(`${this.baseUrl}/api/stock/${ticker}`, { params })
      .pipe(
        retry(1),
        tap((data) => {
          if (data.fallbackTriggered && data.fallbackReason) {
            this.notify.warn(
              '⚠️ Data Source Switch',
              data.fallbackReason,
              {
                label: 'Force Yahoo Finance',
                action: () => {
                  // User can acknowledge — preference stored in localStorage
                  localStorage.setItem('forceYahoo', 'true');
                },
              }
            );
          }
        }),
        catchError((err) => {
          this.notify.error('Failed to load stock data', `${ticker}: ${err.message}`);
          return throwError(() => err);
        })
      );
  }

  /**
   * Fetch OHLCV data for a cryptocurrency from CoinGecko via backend proxy.
   */
  getCryptoData(
    coinId: string,
    interval: Interval,
    currency: string
  ): Observable<ChartData> {
    const params = new HttpParams()
      .set('interval', interval)
      .set('currency', currency.toLowerCase());
    return this.http
      .get<ChartData>(`${this.baseUrl}/api/crypto/${coinId}`, { params })
      .pipe(
        retry(1),
        catchError((err) => {
          this.notify.error('Failed to load crypto data', `${coinId}: ${err.message}`);
          return throwError(() => err);
        })
      );
  }
}
