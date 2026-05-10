import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { LayoutService } from '../../services/layout.service';
import { ChartPanelComponent } from '../chart-panel/chart-panel.component';
import { AssetSearchModalComponent } from '../asset-search-modal/asset-search-modal.component';
import { CurrencyToggleComponent } from '../currency-toggle/currency-toggle.component';
import { Panel } from '../../models/panel.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    DragDropModule,
    ChartPanelComponent,
    AssetSearchModalComponent,
    CurrencyToggleComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  readonly layout = inject(LayoutService);

  /** Controls whether the asset search modal is open */
  readonly isSearchOpen = signal(false);

  openSearch(): void  { this.isSearchOpen.set(true); }
  closeSearch(): void { this.isSearchOpen.set(false); }

  trackPanel(_: number, panel: Panel): string {
    return panel.id;
  }

  onDrop(event: CdkDragDrop<Panel[]>): void {
    this.layout.reorderPanels(event.previousIndex, event.currentIndex);
  }
}
