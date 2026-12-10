import { Component, Input, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle, wifiOutline } from 'ionicons/icons';
import { ActivityService } from '../../core/services/activity.service';
import { CardsService } from '../../core/services/cards.service';
import { SecurityService } from '../../core/services/security.service';
import { UiService } from '../../core/services/ui.service';
import { lastFour } from '../../core/utils/card.utils';
import { CardVisualComponent } from '../../shared/card-visual.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';

@Component({
  selector: 'app-pay',
  standalone: true,
  imports: [FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent, IonInput, CardVisualComponent, EmptyStateComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button [defaultHref]="'/card/' + id" text=""></ion-back-button></ion-buttons>
        <ion-title>Pagar</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      @if (card(); as c) {
        <div class="page">
          <app-card-visual [issuer]="c.issuer" [holder]="c.holder" [number]="c.number" [expiry]="c.expiry" [brand]="c.brand" [theme]="c.theme" [compact]="true"></app-card-visual>
          <div class="terminal" [class.done]="done()" [class.busy]="busy()">
            <div class="ring r1"></div>
            <div class="ring r2"></div>
            <div class="core">
              <ion-icon [name]="done() ? 'checkmark-circle' : 'wifi-outline'"></ion-icon>
            </div>
          </div>
          <p class="hint">{{ done() ? 'Pago simulado aprobado' : busy() ? 'Acerca tu teléfono al terminal…' : 'Simulación de pago por proximidad' }}</p>
          <ion-input [(ngModel)]="amount" type="number" inputmode="decimal" label="Monto (S/)" labelPlacement="floating" fill="outline" min="0" step="0.01"></ion-input>
          <ion-button expand="block" class="ion-margin-top" [disabled]="busy()" (click)="pay()">Pagar S/ {{ shownAmount() }}</ion-button>
          <p class="note">Es una demostración: no se realiza ningún cobro real.</p>
        </div>
      } @else {
        <app-empty-state icon="card-outline" title="Tarjeta no encontrada" text="Puede que se haya eliminado."></app-empty-state>
      }
    </ion-content>
  `,
  styles: [
    `
      .terminal {
        position: relative;
        width: 180px;
        height: 180px;
        margin: 24px auto 8px;
        display: grid;
        place-items: center;
      }
      .core {
        width: 84px;
        height: 84px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-size: 40px;
        color: #fff;
        background: var(--app-gradient);
        box-shadow: var(--app-shadow);
        z-index: 1;
      }
      .done .core {
        background: var(--ion-color-success);
      }
      .ring {
        position: absolute;
        inset: 0;
        border-radius: 50%;
        border: 2px solid var(--ion-color-primary);
        opacity: 0;
      }
      .busy .ring {
        animation: pulse 1.6s infinite;
      }
      .busy .r2 {
        animation-delay: 0.8s;
      }
      .hint {
        text-align: center;
        font-weight: 600;
        margin: 0 0 16px;
      }
      .note {
        text-align: center;
        font-size: 12px;
        color: var(--ion-color-medium);
      }
      @keyframes pulse {
        0% {
          transform: scale(0.5);
          opacity: 0.7;
        }
        100% {
          transform: scale(1.1);
          opacity: 0;
        }
      }
    `
  ]
})
export class PayPage {
  @Input() id = '';

  private readonly cards = inject(CardsService);
  private readonly security = inject(SecurityService);
  private readonly activity = inject(ActivityService);
  private readonly ui = inject(UiService);

  readonly card = computed(() => this.cards.byId(this.id));
  readonly busy = signal(false);
  readonly done = signal(false);
  amount: number | string = 25;

  constructor() {
    addIcons({ checkmarkCircle, wifiOutline });
  }

  shownAmount(): string {
    const n = Number(this.amount);
    return Number.isFinite(n) && n > 0 ? n.toFixed(2) : '0.00';
  }

  async pay(): Promise<void> {
    const c = this.card();
    const n = Number(this.amount);
    if (!c || !Number.isFinite(n) || n <= 0) {
      this.ui.error('Ingresa un monto válido');
      return;
    }
    if (c.frozen) {
      this.ui.error('La tarjeta está congelada');
      return;
    }
    if (!(await this.security.confirmIdentity(`Confirma el pago de S/ ${n.toFixed(2)}`))) return;
    this.done.set(false);
    this.busy.set(true);
    await new Promise((r) => setTimeout(r, 2200));
    this.busy.set(false);
    this.done.set(true);
    this.ui.success('Pago simulado aprobado');
    this.activity.log('payment', `S/ ${n.toFixed(2)} con ${c.alias} •••• ${lastFour(c.number)} (simulado)`);
  }
}
