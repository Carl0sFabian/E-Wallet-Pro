import { Injectable, effect, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications, ScheduleOptions } from '@capacitor/local-notifications';
import { CardsService } from './cards.service';
import { RemindersService } from './reminders.service';
import { SettingsService } from './settings.service';
import { expiryEnd } from '../utils/card.utils';
import { AuthService } from './auth.service';

const hashId = (value: string): number => {
  let h = 7;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h) % 2147483000;
};

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly cards = inject(CardsService);
  private readonly reminders = inject(RemindersService);
  private readonly settings = inject(SettingsService);
  private readonly auth = inject(AuthService);

  readonly permission = signal<'granted' | 'denied' | 'prompt'>('prompt');
  readonly native = Capacitor.isNativePlatform();

  constructor() {
    effect(() => {
      const cards = this.cards.cards();
      const reminders = this.reminders.reminders();
      const days = this.settings.settings().expiryReminderDays;
      if (this.auth.user()) queueMicrotask(() => void this.sync(cards, reminders, days));
    });
  }

  async refreshPermission(): Promise<void> {
    if (this.native) {
      try {
        const res = await LocalNotifications.checkPermissions();
        this.permission.set(res.display === 'granted' ? 'granted' : res.display === 'denied' ? 'denied' : 'prompt');
      } catch {
        this.permission.set('denied');
      }
    } else if ('Notification' in window) {
      this.permission.set(Notification.permission === 'default' ? 'prompt' : (Notification.permission as 'granted' | 'denied'));
    } else {
      this.permission.set('denied');
    }
  }

  async request(): Promise<boolean> {
    if (this.native) {
      const res = await LocalNotifications.requestPermissions();
      await this.refreshPermission();
      return res.display === 'granted';
    }
    if (!('Notification' in window)) return false;
    const res = await Notification.requestPermission();
    await this.refreshPermission();
    return res === 'granted';
  }

  private async sync(
    cards: ReturnType<CardsService['cards']>,
    reminders: ReturnType<RemindersService['reminders']>,
    days: number
  ): Promise<void> {
    await this.refreshPermission();
    if (this.permission() !== 'granted') return;
    const now = Date.now();
    const items: { id: number; title: string; body: string; at: Date; every?: 'month' | 'year' }[] = [];

    for (const r of reminders) {
      if (r.done || r.dueAt <= now) continue;
      const card = cards.find((c) => c.id === r.cardId);
      items.push({
        id: hashId(`r:${r.id}`),
        title: r.title,
        body: r.note || (card ? `Tarjeta ${card.alias}` : 'Recordatorio de pago'),
        at: new Date(r.dueAt),
        every: r.repeat === 'monthly' ? 'month' : r.repeat === 'yearly' ? 'year' : undefined
      });
    }

    for (const c of cards) {
      const end = expiryEnd(c.expiry);
      if (!end) continue;
      const at = new Date(end.getTime() - days * 86400000);
      at.setHours(9, 0, 0, 0);
      if (at.getTime() <= now) continue;
      items.push({
        id: hashId(`c:${c.id}`),
        title: 'Tarjeta por vencer',
        body: `${c.alias} vence en ${days} días (${c.expiry})`,
        at
      });
    }

    if (this.native) {
      try {
        const pending = await LocalNotifications.getPending();
        if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications });
        if (items.length) {
          const options: ScheduleOptions = {
            notifications: items.map((i) => ({
              id: i.id,
              title: i.title,
              body: i.body,
              schedule: { at: i.at, every: i.every, allowWhileIdle: true }
            }))
          };
          await LocalNotifications.schedule(options);
        }
      } catch {
        return;
      }
    } else {
      this.showDueOnWeb(reminders);
    }
  }

  private showDueOnWeb(reminders: ReturnType<RemindersService['reminders']>): void {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const shownKey = 'ew:shown';
    let shown: string[] = [];
    try {
      shown = JSON.parse(sessionStorage.getItem(shownKey) || '[]');
    } catch {
      shown = [];
    }
    const due = reminders.filter((r) => !r.done && r.dueAt <= Date.now() && !shown.includes(r.id));
    due.forEach((r) => new Notification(r.title, { body: r.note || 'Recordatorio de pago', icon: 'assets/icon/icon-192.png' }));
    if (due.length) sessionStorage.setItem(shownKey, JSON.stringify([...shown, ...due.map((r) => r.id)]));
  }
}
