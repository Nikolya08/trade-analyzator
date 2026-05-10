import {
  Component,
  EventEmitter,
  Output,
  inject,
  signal,
  computed,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AssetCatalogEntry, KNOWN_ASSETS } from '../../models/asset.model';
import { LayoutService } from '../../services/layout.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-asset-search-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-search-modal.component.html',
  styleUrl: './asset-search-modal.component.css',
})
export class AssetSearchModalComponent implements OnInit {
  @Output() close = new EventEmitter<void>();

  readonly layout = inject(LayoutService);
  private readonly http   = inject(HttpClient);

  readonly query    = signal('');
  readonly isLoading = signal(false);

  // IDs of assets already on the dashboard
  readonly addedIds = computed(() =>
    new Set(this.layout.panels().map((p) => p.asset.id))
  );

  readonly results = signal<AssetCatalogEntry[]>([]);

  private readonly search$ = new Subject<string>();

  constructor() {
    // Debounce search input
    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.runSearch(q));
  }

  ngOnInit(): void {
    // Show full catalog on open
    this.results.set(KNOWN_ASSETS);
  }

  onQueryChange(q: string): void {
    this.query.set(q);
    this.search$.next(q.trim());
  }

  addAsset(entry: AssetCatalogEntry): void {
    if (this.layout.isFull()) return;
    this.layout.addPanel({
      id:              entry.id,
      ticker:          entry.ticker,
      name:            entry.name,
      type:            entry.type,
      defaultCurrency: entry.defaultCurrency,
    });
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('overlay-backdrop')) {
      this.close.emit();
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.close.emit();
  }

  // Group results by type
  readonly stocks = computed(() =>
    this.results().filter((r) => r.type === 'stock')
  );
  readonly crypto = computed(() =>
    this.results().filter((r) => r.type === 'crypto')
  );

  private runSearch(q: string): void {
    if (!q) {
      this.results.set(KNOWN_ASSETS);
      return;
    }
    const lower = q.toLowerCase();
    const local = KNOWN_ASSETS.filter(
      (a) =>
        a.ticker.toLowerCase().includes(lower) ||
        a.name.toLowerCase().includes(lower)
    );
    this.results.set(local);
  }
}
