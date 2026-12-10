import { Injectable, effect, signal } from '@angular/core';
import { AppSettings, ThemeMode } from '../models/models';

const KEY = 'ew:settings';

const DEFAULTS: AppSettings = {
  theme: 'system',
  autoLockSeconds: 30,
  biometrics: false,
  expiryReminderDays: 30
};

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly settings = signal<AppSettings>(this.load());
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    effect(() => {
      localStorage.setItem(KEY, JSON.stringify(this.settings()));
      this.applyTheme(this.settings().theme);
    });
    this.media.addEventListener('change', () => this.applyTheme(this.settings().theme));
  }

  patch(value: Partial<AppSettings>): void {
    this.settings.update((s) => ({ ...s, ...value }));
  }

  private load(): AppSettings {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    } catch {
      return { ...DEFAULTS };
    }
  }

  private applyTheme(mode: ThemeMode): void {
    const dark = mode === 'dark' || (mode === 'system' && this.media.matches);
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0f1020' : '#4338ca');
  }
}
