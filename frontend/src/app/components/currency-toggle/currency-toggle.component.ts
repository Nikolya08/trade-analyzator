import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Currency } from '../../models/currency.model';
import { CurrencyService } from '../../services/currency.service';

const CURRENCIES: Currency[] = ['USD', 'EUR', 'UAH'];

@Component({
  selector: 'app-currency-toggle',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './currency-toggle.component.html',
  styleUrl: './currency-toggle.component.css',
})
export class CurrencyToggleComponent {
  readonly currencyService = inject(CurrencyService);
  readonly currencies = CURRENCIES;

  select(c: Currency): void {
    this.currencyService.setActiveCurrency(c);
  }
}
