import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, Notification } from './services/notification.service';
import { DashboardComponent } from './components/dashboard/dashboard.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, DashboardComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly notify = inject(NotificationService);

  trackNotification(_: number, n: Notification): string {
    return n.id;
  }

  onAction(n: Notification): void {
    n.action?.action();
    this.notify.dismiss(n.id);
  }
}
