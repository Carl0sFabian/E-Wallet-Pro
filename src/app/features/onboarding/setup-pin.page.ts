import { Component, Input, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonToggle } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { shieldCheckmarkOutline } from 'ionicons/icons';
import { AuthService } from '../../core/services/auth.service';
import { SecurityService } from '../../core/services/security.service';
import { SettingsService } from '../../core/services/settings.service';
import { UiService } from '../../core/services/ui.service';
import { PinPadComponent } from '../../shared/pin-pad.component';

@Component({
  selector: 'app-setup-pin',
  standalone: true,
  imports: [IonContent, IonButton, IonIcon, IonToggle, PinPadComponent],
  template: `
    <ion-content>
      <div class="wrap">
        <div class="badge"><ion-icon name="shield-checkmark-outline"></ion-icon></div>
        <h1>{{ step() === 'create' ? (change ? 'Nuevo PIN' : 'Crea tu PIN') : 'Confirma tu PIN' }}</h1>
        <p>
          {{
            step() === 'create'
              ? 'Protegerá tus tarjetas en este dispositivo. Lo pediremos al abrir la app y antes de mostrar un número.'
              : 'Escribe el mismo PIN otra vez.'
          }}
        </p>
        <app-pin-pad #pad [message]="message()" [isError]="isError()" (completed)="onPin($event)"></app-pin-pad>
        @if (step() === 'create' && !change && security.biometricAvailable()) {
          <label class="bio">
            <span>Usar huella o rostro para desbloquear</span>
            <ion-toggle [checked]="bio()" (ionChange)="bio.set($event.detail.checked)"></ion-toggle>
          </label>
        }
        @if (change) {
          <ion-button fill="clear" size="small" (click)="cancel()">Cancelar</ion-button>
        } @else {
          <ion-button fill="clear" size="small" (click)="logout()">Usar otra cuenta</ion-button>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .wrap {
        max-width: 360px;
        margin: 0 auto;
        padding: calc(env(safe-area-inset-top) + 40px) 20px 24px;
        text-align: center;
      }
      .badge {
        width: 84px;
        height: 84px;
        margin: 0 auto 8px;
        border-radius: 28px;
        display: grid;
        place-items: center;
        font-size: 42px;
        color: #fff;
        background: var(--app-gradient);
        box-shadow: var(--app-shadow);
      }
      h1 {
        margin: 12px 0 6px;
        font-weight: 800;
      }
      p {
        margin: 0 0 12px;
        color: var(--ion-color-medium);
      }
      .bio {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin: 18px 0 6px;
        padding: 12px 16px;
        border-radius: 16px;
        background: var(--ion-item-background);
        box-shadow: var(--app-shadow);
        text-align: left;
        font-size: 14px;
      }
    `
  ]
})
export class SetupPinPage {
  readonly security = inject(SecurityService);
  private readonly settings = inject(SettingsService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);

  @Input() change?: string;
  @ViewChild('pad') pad?: PinPadComponent;

  readonly step = signal<'create' | 'confirm'>('create');
  readonly message = signal('');
  readonly isError = signal(false);
  readonly bio = signal(true);
  private first = '';

  constructor() {
    addIcons({ shieldCheckmarkOutline });
  }

  async onPin(pin: string): Promise<void> {
    if (this.step() === 'create') {
      if (/^(\d)\1+$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin)) {
        this.pad?.reset(true);
        this.isError.set(true);
        this.message.set('Elige un PIN menos obvio');
        return;
      }
      this.first = pin;
      this.step.set('confirm');
      this.isError.set(false);
      this.message.set('');
      this.pad?.reset();
      return;
    }
    if (pin !== this.first) {
      this.pad?.reset(true);
      this.ui.haptic('error');
      this.step.set('create');
      this.first = '';
      this.isError.set(true);
      this.message.set('Los PIN no coinciden. Intenta de nuevo');
      return;
    }
    await this.security.setPin(pin, !!this.change);
    if (!this.change) this.settings.patch({ biometrics: this.security.biometricAvailable() && this.bio() });
    this.security.unlock();
    this.ui.success(this.change ? 'PIN actualizado' : 'PIN creado');
    await this.router.navigateByUrl(this.change ? '/app/settings' : '/app/cards', { replaceUrl: true });
  }

  cancel(): void {
    this.router.navigateByUrl('/app/settings', { replaceUrl: true });
  }

  logout(): void {
    this.auth.signOut();
  }
}
