import { Injectable, computed, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Subscription, firstValueFrom } from 'rxjs';
import { Activity, ActivityType } from '../models/models';
import { Backend } from '../backend/backend';

const DEVICE_KEY = 'ew:deviceId';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly backend = inject(Backend);
  private sub?: Subscription;
  private uid = '';

  readonly items = signal<Activity[]>([]);
  readonly alerts = computed(() => this.items().filter((a) => a.newDevice || a.type === 'pin_failed'));
  readonly deviceId = this.ensureDeviceId();
  readonly deviceLabel = this.buildLabel();

  start(uid: string): void {
    this.stop();
    this.uid = uid;
    this.sub = this.backend.watch<Activity>(`users/${uid}/activity`).subscribe({
      next: (list) => this.items.set([...list].sort((a, b) => b.createdAt - a.createdAt)),
      error: () => this.items.set([])
    });
  }

  stop(): void {
    this.sub?.unsubscribe();
    this.items.set([]);
    this.uid = '';
  }

  async log(type: ActivityType, detail = '', uid = this.uid): Promise<void> {
    if (!uid) return;
    try {
      await this.backend.add(`users/${uid}/activity`, {
        type,
        detail,
        device: this.deviceLabel,
        deviceId: this.deviceId,
        newDevice: false,
        createdAt: Date.now()
      });
    } catch {
      return;
    }
  }

  async logLogin(uid: string): Promise<boolean> {
    let known = true;
    try {
      const past = await firstValueFrom(this.backend.watch<Activity>(`users/${uid}/activity`));
      known = past.length === 0 || past.some((a) => a.deviceId === this.deviceId);
    } catch {
      known = true;
    }
    try {
      await this.backend.add(`users/${uid}/activity`, {
        type: known ? 'login' : 'new_device',
        detail: known ? 'Inicio de sesión' : 'Inicio de sesión desde un dispositivo nuevo',
        device: this.deviceLabel,
        deviceId: this.deviceId,
        newDevice: !known,
        createdAt: Date.now()
      });
    } catch {
      return known;
    }
    return known;
  }

  private ensureDeviceId(): string {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(8)))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  }

  private buildLabel(): string {
    const platform = Capacitor.getPlatform();
    if (platform === 'android') return 'App Android';
    if (platform === 'ios') return 'App iPhone';
    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
    const os = /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Android/.test(ua) ? 'Android' : /Linux/.test(ua) ? 'Linux' : '';
    return `Web · ${browser}${os ? ' en ' + os : ''}`;
  }
}
