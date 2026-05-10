import { Asset } from './asset.model';

/** Supported time intervals for chart display */
export type Interval = '1D' | '1W' | '1M' | '3M' | '1Y';

/** Supported display currencies */
export type PanelCurrency = 'USD' | 'EUR' | 'UAH';

/** A single chart panel on the dashboard */
export interface Panel {
  /** Unique UUID for this panel instance */
  id: string;
  /** The asset being displayed */
  asset: Asset;
  /** Currently selected time interval */
  interval: Interval;
  /** Currency override for this panel (falls back to asset.defaultCurrency) */
  currency: PanelCurrency;
}
