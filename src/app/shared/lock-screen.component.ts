import { Component, ViewChild, effect, inject, signal } from '@angular/core';
import { IonButton } from '@ionic/angular/standalone';
import { AuthService } from '../core/services/auth.service';
import { SecurityService } from '../core/services/security.service';
import { SettingsService } from '../core/services/settings.service';
import { UiService } from '../core/services/ui.service';
import { LogoComponent } from './logo.component';
import { PinPadComponent } from './pin-pad.component';

@Component({
  selector: 'app-lock-screen',
  standalone: true,
  imports: [IonButton, LogoComponent, PinPadComponent],
  template: `
    <div class="lock">
      <app-logo [size]="72" [showName]="false"></app-logo>
      <h2>Billetera bloqueada</h2>
      <p class="hint">Ingresa tu PIN para continuar</p>
      <app-pin-pad
        #pad
        [message]="message()"
        [isError]="isError()"
        [disabled]="cooldown() > 0 || checking()"
        [showBiometric]="canBiometric()"
        (completed)="submit($event)"
        (biometric)="useBiometric()"
      ></app-pin-pad>
      <ion-button fill="clear" size="small" (click)="forgot()">¿Olvidaste tu PIN?</ion-button>
      <ion-button fill="clear" size="small" color="medium" (click)="logout()">Cerrar sesión</ion-button>
    </div>
  `,
  styles: [
    `
      .lock {
        position: fixed;
        inset: 0;
        z-index: 100000;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 24px;
        gap: 6px;
        background: var(--ion-background-color);
        color: var(--ion-text-color);
      }
      h2 {
        margin: 16px 0 0;
        font-weight: 800;
      }
      .hint {
        margin: 0 0 12px;
        color: var(--ion-color-medium);
      }
    `
  ]
})
export class LockScreenComponent {
  private readonly security = inject(SecurityService);
  private readonly settings = inject(SettingsService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);

  @ViewChild('pad') pad?: PinPadComponent;

  readonly message = signal('');
  readonly isError = signal(false);
  readonly cooldown = signal(0);
  readonly checking = signal(false);
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    effect(() => {
      if (this.security.locked() && this.canBiometric()) setTimeout(() => this.useBiometric(), 350);
    });
    const left = this.security.cooldownSeconds();
    if (left > 0) this.startCooldown(left);
  }

  canBiometric(): boolean {
    return this.security.biometricAvailable() && this.settings.settings().biometrics;
  }

  async useBiometric(): Promise<void> {
    if (await this.security.tryBiometric('Desbloquea tu billetera')) this.security.unlock();
  }

  async submit(pin: string): Promise<void> {
    this.checking.set(true);
    const result = await this.security.verifyPin(pin);
    this.checking.set(false);
    if (result === 'ok') {
      this.message.set('');
      this.pad?.reset();
      this.security.unlock();
      return;
    }
    this.pad?.reset(true);
    this.ui.haptic('error');
    if (result === 'reset') {
      await this.auth.forceSignOut();
      this.ui.error('Demasiados intentos. Inicia sesión de nuevo');
      return;
    }
    if (result === 'cooldown') {
      this.startCooldown(this.security.cooldownSeconds());
      return;
    }
    this.isError.set(true);
    this.message.set('PIN incorrecto');
  }

  async forgot(): Promise<void> {
    const ok = await this.ui.confirm(
      '¿Olvidaste tu PIN?',
      'Cerraremos tu sesión en este dispositivo. Al volver a entrar con tu contraseña podrás crear un PIN nuevo.',
      'Cerrar sesión',
      true
    );
    if (!ok) return;
    await this.security.removePin();
    await this.auth.signOut();
  }

  async logout(): Promise<void> {
    if (await this.ui.confirm('Cerrar sesión', 'Tendrás que ingresar tu correo y contraseña otra vez. Tu PIN seguirá guardado en este dispositivo.', 'Cerrar sesión')) await this.auth.signOut();
  }

  private startCooldown(seconds: number): void {
    clearInterval(this.timer);
    this.cooldown.set(seconds);
    this.isError.set(true);
    this.message.set(`Demasiados intentos. Espera ${seconds} s`);
    this.timer = setInterval(() => {
      const left = this.security.cooldownSeconds();
      this.cooldown.set(left);
      if (left <= 0) {
        clearInterval(this.timer);
        this.isError.set(false);
        this.message.set('');
      } else {
        this.message.set(`Demasiados intentos. Espera ${left} s`);
      }
    }, 1000);
  }
}
