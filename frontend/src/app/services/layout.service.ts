import { Injectable, signal, computed } from '@angular/core';
import { Panel, Interval, PanelCurrency } from '../models/panel.model';
import { Asset } from '../models/asset.model';
import { KNOWN_ASSETS } from '../models/asset.model';

const LS_KEY_PANELS = 'ta_panels';
const MAX_PANELS = 10;

/** Generate a simple unique ID (no uuid dependency needed) */
function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/** Default 10 panels pre-loaded on first launch */
function buildDefaultPanels(): Panel[] {
  const defaults: Array<{ id: string; interval: Interval; currency: PanelCurrency }> = [
    { id: 'bitcoin',  interval: '1M', currency: 'EUR' },
    { id: 'ethereum', interval: '1M', currency: 'EUR' },
    { id: 'INTC',     interval: '1M', currency: 'USD' },
    { id: 'MU',       interval: '1M', currency: 'USD' },
    { id: 'AVGO',     interval: '1M', currency: 'USD' },
    { id: 'SNOW',     interval: '1M', currency: 'USD' },
    { id: 'EQIX',     interval: '1M', currency: 'USD' },
    { id: 'CEG',      interval: '1M', currency: 'USD' },
    { id: 'ANET',     interval: '1M', currency: 'USD' },
    { id: 'CSCO',     interval: '1M', currency: 'USD' },
  ];

  return defaults.map(({ id, interval, currency }) => {
    const asset = KNOWN_ASSETS.find((a) => a.id === id)!;
    return { id: uid(), asset, interval, currency };
  });
}

/** Load panels from localStorage or return defaults */
function loadPanels(): Panel[] {
  try {
    const raw = localStorage.getItem(LS_KEY_PANELS);
    if (raw) {
      const parsed: Panel[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // corrupted localStorage — fall through to defaults
  }
  return buildDefaultPanels();
}

@Injectable({ providedIn: 'root' })
export class LayoutService {
  // ── Signals ────────────────────────────────────────────────────────────────
  readonly panels = signal<Panel[]>(loadPanels());

  /** True when the dashboard is at the 10-panel limit */
  readonly isFull = computed(() => this.panels().length >= MAX_PANELS);

  /** Currently opened panel count */
  readonly panelCount = computed(() => this.panels().length);

  // ── Panel mutations ────────────────────────────────────────────────────────

  /** Add a new panel for the given asset (no-op if already present or full) */
  addPanel(asset: Asset): void {
    const current = this.panels();
    if (current.length >= MAX_PANELS) return;
    if (current.some((p) => p.asset.id === asset.id)) return; // already shown

    const panel: Panel = {
      id:       uid(),
      asset,
      interval: '1M',
      currency: asset.defaultCurrency,
    };
    this.save([...current, panel]);
  }

  /** Remove a panel by its panel id */
  removePanel(panelId: string): void {
    this.save(this.panels().filter((p) => p.id !== panelId));
  }

  /** Reorder panels via CDK DragDrop previousIndex / currentIndex */
  reorderPanels(previousIndex: number, currentIndex: number): void {
    const list = [...this.panels()];
    const [moved] = list.splice(previousIndex, 1);
    list.splice(currentIndex, 0, moved);
    this.save(list);
  }

  /** Update the interval for a specific panel */
  setPanelInterval(panelId: string, interval: Interval): void {
    this.save(
      this.panels().map((p) =>
        p.id === panelId ? { ...p, interval } : p
      )
    );
  }

  /** Update the currency for a specific panel */
  setPanelCurrency(panelId: string, currency: PanelCurrency): void {
    this.save(
      this.panels().map((p) =>
        p.id === panelId ? { ...p, currency } : p
      )
    );
  }

  /** Reset to defaults (wipes localStorage) */
  resetToDefaults(): void {
    this.save(buildDefaultPanels());
  }

  // ── Private ────────────────────────────────────────────────────────────────

  private save(panels: Panel[]): void {
    this.panels.set(panels);
    try {
      localStorage.setItem(LS_KEY_PANELS, JSON.stringify(panels));
    } catch {
      console.warn('[LayoutService] localStorage write failed');
    }
  }
}
