import {
  Component,
  Input,
  OnInit,
  OnChanges,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  ViewChild,
  inject,
  signal,
  computed,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
} from 'lightweight-charts';
import { Panel, Interval, PanelCurrency } from '../../models/panel.model';
import { ChartData } from '../../models/asset.model';
import { AssetService } from '../../services/asset.service';
import { CurrencyService } from '../../services/currency.service';
import { LayoutService } from '../../services/layout.service';
import { Subscription } from 'rxjs';

const INTERVALS: Interval[] = ['1D', '1W', '1M', '3M', '1Y'];

@Component({
  selector: 'app-chart-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './chart-panel.component.html',
  styleUrl: './chart-panel.component.css',
})
export class ChartPanelComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
  @Input({ required: true }) panel!: Panel;
  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('volumeContainer', { static: true }) volumeContainer!: ElementRef<HTMLDivElement>;

  private readonly assetSvc  = inject(AssetService);
  private readonly currency  = inject(CurrencyService);
  private readonly layout    = inject(LayoutService);

  // ── State signals ──────────────────────────────────────────────────────────
  readonly isLoading   = signal(true);
  readonly hasError    = signal(false);
  readonly chartData   = signal<ChartData | null>(null);
  readonly intervals   = INTERVALS;

  readonly currentPrice = computed(() => {
    const d = this.chartData();
    if (!d) return null;
    const converted = this.currency.convert(
      d.currentPrice,
      d.currency,
      this.panel.currency
    );
    return this.currency.format(converted, this.panel.currency);
  });

  readonly changePercent = computed(() => this.chartData()?.changePercent ?? null);
  readonly isPositive    = computed(() => (this.changePercent() ?? 0) >= 0);
  readonly sourceBadge   = computed(() => this.chartData()?.source ?? '');

  // ── TradingView chart instances ────────────────────────────────────────────
  private chart!: IChartApi;
  private candleSeries!: ISeriesApi<'Candlestick'>;
  private volumeSeries!: ISeriesApi<'Histogram'>;
  private sub?: Subscription;
  private resizeObserver?: ResizeObserver;

  ngOnInit(): void {
    this.loadData();
  }

  ngAfterViewInit(): void {
    this.initChart();
    this.setupResizeObserver();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Reload when interval or currency changes
    if ((changes['panel'] && !changes['panel'].firstChange)) {
      this.loadData();
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.resizeObserver?.disconnect();
    this.chart?.remove();
  }

  // ── Public actions ─────────────────────────────────────────────────────────

  setInterval(interval: Interval): void {
    this.layout.setPanelInterval(this.panel.id, interval);
  }

  removePanel(): void {
    this.layout.removePanel(this.panel.id);
  }

  retryLoad(): void {
    this.loadData();
  }

  // ── Private ────────────────────────────────────────────────────────────────

  private loadData(): void {
    this.sub?.unsubscribe();
    this.isLoading.set(true);
    this.hasError.set(false);

    const { asset, interval, currency } = this.panel;
    const obs = asset.type === 'stock'
      ? this.assetSvc.getStockData(asset.id, interval)
      : this.assetSvc.getCryptoData(asset.id, interval, currency);

    this.sub = obs.subscribe({
      next: (data) => {
        this.chartData.set(data);
        this.isLoading.set(false);
        this.renderChart(data);
      },
      error: () => {
        this.isLoading.set(false);
        this.hasError.set(true);
      },
    });
  }

  private initChart(): void {
    const el = this.chartContainer.nativeElement;

    this.chart = createChart(el, {
      width:  el.clientWidth,
      height: 260,
      layout: {
        background:  { type: ColorType.Solid, color: 'transparent' },
        textColor:   '#94a3b8',
        fontFamily:  "'JetBrains Mono', monospace",
        fontSize:    11,
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.03)' },
        horzLines: { color: 'rgba(255,255,255,0.03)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine:  { color: 'rgba(108,99,255,0.5)', labelBackgroundColor: '#6c63ff' },
        horzLine:  { color: 'rgba(108,99,255,0.5)', labelBackgroundColor: '#6c63ff' },
      },
      rightPriceScale: {
        borderColor: 'rgba(255,255,255,0.05)',
        scaleMargins: { top: 0.1, bottom: 0.2 },
      },
      timeScale: {
        borderColor:       'rgba(255,255,255,0.05)',
        timeVisible:       true,
        secondsVisible:    false,
      },
    });

    // Candlestick series
    this.candleSeries = this.chart.addSeries(CandlestickSeries, {
      upColor:        '#22d3a0',
      downColor:      '#ff4d6d',
      borderUpColor:  '#22d3a0',
      borderDownColor:'#ff4d6d',
      wickUpColor:    '#22d3a0',
      wickDownColor:  '#ff4d6d',
    });

    // Volume histogram — overlaid at the bottom
    this.volumeSeries = this.chart.addSeries(HistogramSeries, {
      priceFormat:     { type: 'volume' },
      priceScaleId:    'volume',
    });
    this.chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.85, bottom: 0 },
    });
  }

  private renderChart(data: ChartData): void {
    if (!this.candleSeries || !data.prices?.length) return;

    const candles = data.prices.map((b) => ({
      time:  b.time as any,
      open:  b.open,
      high:  b.high,
      low:   b.low,
      close: b.close,
    }));

    const volumes = data.prices.map((b) => ({
      time:  b.time as any,
      value: b.volume,
      color: b.close >= b.open
        ? 'rgba(34,211,160,0.25)'
        : 'rgba(255,77,109,0.25)',
    }));

    this.candleSeries.setData(candles);
    this.volumeSeries.setData(volumes);
    this.chart.timeScale().fitContent();
  }

  private setupResizeObserver(): void {
    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry && this.chart) {
        this.chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    this.resizeObserver.observe(this.chartContainer.nativeElement);
  }
}
