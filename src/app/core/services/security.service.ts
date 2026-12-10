import { Injectable, inject, signal } from '@angular/core';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { ModalController } from '@ionic/angular/standalone';
import { ActivityService } from './activity.service';
import { SettingsService } from './settings.service';

interface PinRecord {
  salt: string;
  hash: string;
  fails: number;
  lockedUntil: number;
}

export type PinResult = 'ok' | 'bad' | 'cooldown' | 'reset';

const MAX_FAILS = 5;
const RESET_FAILS = 10;

const toHex = (buf: ArrayBuffer): string =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

async function derive(pin: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 },
    key,
    256
  );
  return toHex(bits);
}

@Injectable({ providedIn: 'root' })
export class SecurityService {
  private readonly settings = inject(SettingsService);
  private readonly activity = inject(ActivityService);
  private readonly modalCtrl = inject(ModalController);

  readonly locked = signal(false);
  readonly hasPin = signal(false);
  readonly biometricAvailable = signal(false);
  private uid = '';
  private hiddenAt = 0;
  private bound = false;

  prepare(uid: string, unlocked = false): void {
    if (this.uid === uid) return;
    this.uid = uid;
    this.hasPin.set(!!this.read());
    this.locked.set(this.hasPin() && !unlocked);
  }

  async start(uid: string, unlocked = false): Promise<void> {
    this.prepare(uid, unlocked);
    await this.refreshBiometric();
    this.bindLifecycle();
  }

  stop(): void {
    this.uid = '';
    this.locked.set(false);
    this.hasPin.set(false);
  }

  lock(): void {
    if (this.uid && this.hasPin()) this.locked.set(true);
  }

  async refreshBiometric(): Promise<void> {
    try {
      const info = await BiometricAuth.checkBiometry();
      this.biometricAvailable.set(info.isAvailable && Capacitor.isNativePlatform());
    } catch {
      this.biometricAvailable.set(false);
    }
  }

  async setPin(pin: string, isChange = false): Promise<void> {
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    this.write({ salt, hash: await derive(pin, salt), fails: 0, lockedUntil: 0 });
    this.hasPin.set(true);
    await this.activity.log(isChange ? 'pin_changed' : 'pin_set', 'PIN de este dispositivo');
  }

  async removePin(): Promise<void> {
    localStorage.removeItem(this.key());
    this.hasPin.set(false);
    this.locked.set(false);
    this.settings.patch({ biometrics: false });
    await this.activity.log('pin_removed', 'PIN de este dispositivo');
  }

  forgetPin(uid: string): void {
    localStorage.removeItem(`ew:pin:${uid}`);
  }

  cooldownSeconds(): number {
    const rec = this.read();
    return rec ? Math.max(0, Math.ceil((rec.lockedUntil - Date.now()) / 1000)) : 0;
  }

  async verifyPin(pin: string): Promise<PinResult> {
    const rec = this.read();
    if (!rec) return 'ok';
    if (rec.lockedUntil > Date.now()) return 'cooldown';
    if ((await derive(pin, rec.salt)) === rec.hash) {
      this.write({ ...rec, fails: 0, lockedUntil: 0 });
      return 'ok';
    }
    const fails = rec.fails + 1;
    if (fails >= RESET_FAILS) {
      await this.activity.log('pin_failed', 'Demasiados intentos fallidos; se cerró la sesión');
      localStorage.removeItem(this.key());
      this.hasPin.set(false);
      return 'reset';
    }
    const lockedUntil = fails >= MAX_FAILS ? Date.now() + Math.min(300, 15 * (fails - MAX_FAILS + 1)) * 1000 : 0;
    this.write({ ...rec, fails, lockedUntil });
    if (fails === MAX_FAILS) await this.activity.log('pin_failed', `${fails} intentos fallidos de PIN`);
    return lockedUntil ? 'cooldown' : 'bad';
  }

  async tryBiometric(reason: string): Promise<boolean> {
    if (!this.settings.settings().biometrics) return false;
    return this.tryBiometricForce(reason);
  }

  async tryBiometricForce(reason: string): Promise<boolean> {
    if (!this.biometricAvailable()) return false;
    try {
      await BiometricAuth.authenticate({
        reason,
        cancelTitle: 'Usar PIN',
        allowDeviceCredential: false,
        androidTitle: 'E-Wallet',
        androidSubtitle: reason
      });
      return true;
    } catch {
      return false;
    }
  }

  unlock(): void {
    this.locked.set(false);
    this.hiddenAt = 0;
  }

  async confirmIdentity(reason: string): Promise<boolean> {
    if (!this.hasPin()) return false;
    if (await this.tryBiometric(reason)) return true;
    const { PinPromptComponent } = await import('../../shared/pin-prompt.component');
    const modal = await this.modalCtrl.create({
      component: PinPromptComponent,
      componentProps: { reason },
      cssClass: 'pin-modal',
      breakpoints: [0, 1],
      initialBreakpoint: 1,
      handle: false
    });
    await modal.present();
    const { data } = await modal.onDidDismiss();
    return data === true;
  }

  private bindLifecycle(): void {
    if (this.bound) return;
    this.bound = true;
    const onHide = () => {
      this.hiddenAt = Date.now();
    };
    const onShow = () => {
      if (!this.uid || !this.hasPin() || !this.hiddenAt) return;
      const elapsed = (Date.now() - this.hiddenAt) / 1000;
      this.hiddenAt = 0;
      if (elapsed >= this.settings.settings().autoLockSeconds) this.locked.set(true);
    };
    if (Capacitor.isNativePlatform()) {
      App.addListener('pause', onHide);
      App.addListener('resume', onShow);
    } else {
      document.addEventListener('visibilitychange', () => (document.hidden ? onHide() : onShow()));
    }
  }

  private key(): string {
    return `ew:pin:${this.uid}`;
  }

  private read(): PinRecord | null {
    try {
      const raw = localStorage.getItem(this.key());
      return raw ? (JSON.parse(raw) as PinRecord) : null;
    } catch {
      return null;
    }
  }

  private write(rec: PinRecord): void {
    localStorage.setItem(this.key(), JSON.stringify(rec));
  }
}
