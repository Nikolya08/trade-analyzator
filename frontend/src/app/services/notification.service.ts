import { Injectable, signal } from '@angular/core';

export type NotificationType = 'info' | 'warn' | 'error' | 'success';

export interface NotificationAction {
  label: string;
  action: () => void;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  action?: NotificationAction;
  /** auto-dismiss after ms (0 = no auto-dismiss) */
  duration: number;
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/**
 * NotificationService
 * Manages a reactive list of toast notifications.
 * Components read `notifications` signal and render toasts.
 * The backend sets `fallbackTriggered` flags; services call this to inform users.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notifications = signal<Notification[]>([]);

  info(title: string, message: string, action?: NotificationAction): void {
    this.push({ type: 'info', title, message, action, duration: 8000 });
  }

  warn(title: string, message: string, action?: NotificationAction): void {
    this.push({ type: 'warn', title, message, action, duration: 10000 });
  }

  error(title: string, message: string, action?: NotificationAction): void {
    this.push({ type: 'error', title, message, action, duration: 12000 });
  }

  success(title: string, message: string, action?: NotificationAction): void {
    this.push({ type: 'success', title, message, action, duration: 5000 });
  }

  dismiss(id: string): void {
    this.notifications.update((list) => list.filter((n) => n.id !== id));
  }

  private push(n: Omit<Notification, 'id'>): void {
    const id = uid();
    this.notifications.update((list) => [...list, { ...n, id }]);

    if (n.duration > 0) {
      setTimeout(() => this.dismiss(id), n.duration);
    }
  }
}
