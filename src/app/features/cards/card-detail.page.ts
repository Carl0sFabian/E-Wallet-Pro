import { Component, Input, OnDestroy, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Clipboard } from '@capacitor/clipboard';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cardOutline,
  copyOutline,
  createOutline,
  eyeOffOutline,
  eyeOutline,
  qrCodeOutline,
  snowOutline,
  starOutline,
  star,
  sunnyOutline,
  trashOutline,
  wifiOutline
} from 'ionicons/icons';
import { ActivityService } from '../../core/services/activity.service';
import { CardsService } from '../../core/services/cards.service';
import { SecurityService } from '../../core/services/security.service';
import { UiService } from '../../core/services/ui.service';
import { BRAND_LABEL, daysToExpiry, formatCard } from '../../core/utils/card.utils';
import { friendlyError } from '../../core/utils/errors';
import { CardVisualComponent } from '../../shared/card-visual.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { CardFormComponent } from './card-form.component';

const REVEAL_SECONDS = 15;

@Component({
  selector: 'app-card-detail',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent, CardVisualComponent, EmptyStateComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/app/cards" text=""></ion-back-button></ion-buttons>
        <ion-title>{{ card()?.alias || 'Tarjeta' }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      @if (card(); as c) {
        <div class="page">
          <app-card-visual [issuer]="c.issuer" [holder]="c.holder" [number]="c.number" [expiry]="c.expiry" [brand]="c.brand" [theme]="c.theme" [frozen]="c.frozen" [favorite]="c.favorite" [revealed]="revealed()"></app-card-visual>

          <div class="reveal">
            @if (revealed()) {
              <ion-button fill="outline" (click)="copy()"><ion-icon slot="start" name="copy-outline"></ion-icon>Copiar</ion-button>
              <ion-button fill="clear" (click)="hide()"><ion-icon slot="start" name="eye-off-outline"></ion-icon>Ocultar ({{ left() }}s)</ion-button>
            } @else {
              <ion-button (click)="reveal()"><ion-icon slot="start" name="eye-outline"></ion-icon>Mostrar número</ion-button>
            }
          </div>

          <div class="actions">
            <button type="button" (click)="toggleFrozen()">
              <ion-icon [name]="c.frozen ? 'sunny-outline' : 'snow-outline'"></ion-icon>
              <span>{{ c.frozen ? 'Descongelar' : 'Congelar' }}</span>
            </button>
            <button type="button" [disabled]="c.frozen" (click)="go('qr')">
              <ion-icon name="qr-code-outline"></ion-icon>
              <span>Compartir QR</span>
            </button>
            <button type="button" [disabled]="c.frozen" (click)="go('pay')">
              <ion-icon name="wifi-outline"></ion-icon>
              <span>Pagar</span>
            </button>
            <button type="button" (click)="toggleFavorite()">
              <ion-icon [name]="c.favorite ? 'star' : 'star-outline'"></ion-icon>
              <span>{{ c.favorite ? 'Quitar favorita' : 'Favorita' }}</span>
            </button>
            <button type="button" (click)="edit()">
              <ion-icon name="create-outline"></ion-icon>
              <span>Editar</span>
            </button>
            <button type="button" class="danger" (click)="remove()">
              <ion-icon name="trash-outline"></ion-icon>
              <span>Eliminar</span>
            </button>
          </div>

          @if (c.frozen) {
            <div class="banner info">
              <ion-icon name="snow-outline"></ion-icon>
              <div>
                <strong>Tarjeta congelada</strong>
                <p>No se puede compartir ni usar para pagar hasta que la descongeles.</p>
              </div>
            </div>
          }

          <div class="section-label">Detalles</div>
          <div class="surface details">
            <div><span>Entidad</span><strong>{{ c.issuer }}</strong></div>
            <div><span>Titular</span><strong>{{ c.holder }}</strong></div>
            <div><span>Red</span><strong>{{ brandLabel() }}</strong></div>
            <div><span>Vence</span><strong>{{ c.expiry }} · {{ expiryText() }}</strong></div>
            <div><span>Agregada</span><strong>{{ addedAt() }}</strong></div>
          </div>
        </div>
      } @else {
        <app-empty-state icon="card-outline" title="Tarjeta no encontrada" text="Puede que se haya eliminado."></app-empty-state>
      }
    </ion-content>
  `,
  styles: [
    `
      .reveal {
        display: flex;
        justify-content: center;
        gap: 8px;
        margin: 14px 0 6px;
      }
      .actions {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        margin: 10px 0 16px;
      }
      .actions button {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 14px 6px;
        border: 0;
        border-radius: 18px;
        background: var(--ion-item-background);
        color: var(--ion-text-color);
        box-shadow: var(--app-shadow);
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .actions button ion-icon {
        font-size: 24px;
        color: var(--ion-color-primary);
      }
      .actions button.danger ion-icon,
      .actions button.danger {
        color: var(--ion-color-danger);
      }
      .actions button:disabled {
        opacity: 0.4;
      }
      .details div {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px solid var(--ion-border-color);
      }
      .details div:last-child {
        border-bottom: 0;
      }
      .details span {
        color: var(--ion-color-medium);
      }
      .details strong {
        text-align: right;
      }
    `
  ]
})
export class CardDetailPage implements OnDestroy {
  @Input() set id(value: string) {
    this.cardId.set(value);
  }

  private readonly cards = inject(CardsService);
  private readonly security = inject(SecurityService);
  private readonly activity = inject(ActivityService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  private readonly modal = inject(ModalController);

  private readonly cardId = signal('');
  readonly card = computed(() => this.cards.byId(this.cardId()));
  readonly revealed = signal(false);
  readonly left = signal(REVEAL_SECONDS);
  private timer?: ReturnType<typeof setInterval>;
  private clipTimer?: ReturnType<typeof setTimeout>;

  readonly brandLabel = computed(() => BRAND_LABEL[this.card()?.brand ?? 'other']);
  readonly expiryText = computed(() => {
    const d = daysToExpiry(this.card()?.expiry ?? '');
    if (d === null) return '';
    if (d < 0) return 'vencida';
    if (d === 0) return 'vence hoy';
    return `en ${d} días`;
  });
  readonly addedAt = computed(() => new Date(this.card()?.createdAt ?? Date.now()).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }));

  constructor() {
    addIcons({ cardOutline, copyOutline, createOutline, eyeOffOutline, eyeOutline, qrCodeOutline, snowOutline, starOutline, star, sunnyOutline, trashOutline, wifiOutline });
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  ngOnDestroy(): void {
    this.hide();
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private readonly onVisibility = () => {
    if (document.hidden) this.hide();
  };

  async reveal(): Promise<void> {
    const c = this.card();
    if (!c) return;
    const ok = await this.security.confirmIdentity('Muestra el número de tu tarjeta');
    if (!ok) {
      if (!this.security.hasPin()) this.ui.error('Configura un PIN para ver tus tarjetas');
      return;
    }
    this.revealed.set(true);
    this.left.set(REVEAL_SECONDS);
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.left.update((n) => n - 1);
      if (this.left() <= 0) this.hide();
    }, 1000);
    this.activity.log('card_revealed', `${c.alias} •••• ${c.number.slice(-4)}`);
  }

  hide(): void {
    clearInterval(this.timer);
    this.revealed.set(false);
  }

  async copy(): Promise<void> {
    const c = this.card();
    if (!c) return;
    try {
      await Clipboard.write({ string: formatCard(c.number) });
      this.ui.success('Número copiado. Se borrará del portapapeles en 30 s');
      clearTimeout(this.clipTimer);
      this.clipTimer = setTimeout(() => Clipboard.write({ string: ' ' }).catch(() => undefined), 30000);
    } catch {
      this.ui.error('No se pudo copiar');
    }
  }

  async toggleFrozen(): Promise<void> {
    const c = this.card();
    if (!c) return;
    try {
      if (!c.frozen) {
        const ok = await this.ui.confirm('Congelar tarjeta', 'No se podrá compartir ni usar para pagar hasta que la descongeles.', 'Congelar');
        if (!ok) return;
        this.hide();
      } else if (!(await this.security.confirmIdentity('Descongela tu tarjeta'))) {
        return;
      }
      await this.cards.setFrozen(c, !c.frozen);
      this.ui.success(c.frozen ? 'Tarjeta descongelada' : 'Tarjeta congelada');
    } catch (e) {
      this.ui.error(friendlyError(e));
    }
  }

  async toggleFavorite(): Promise<void> {
    const c = this.card();
    if (c) await this.cards.setFavorite(c, !c.favorite).catch((e) => this.ui.error(friendlyError(e)));
  }

  async edit(): Promise<void> {
    const c = this.card();
    if (!c) return;
    if (!(await this.security.confirmIdentity('Edita tu tarjeta'))) return;
    const m = await this.modal.create({ component: CardFormComponent, componentProps: { card: c } });
    await m.present();
  }

  async remove(): Promise<void> {
    const c = this.card();
    if (!c) return;
    const ok = await this.ui.confirm('Eliminar tarjeta', `Se eliminará "${c.alias}" de tu billetera. No se puede deshacer.`, 'Eliminar', true);
    if (!ok || !(await this.security.confirmIdentity('Confirma para eliminar la tarjeta'))) return;
    try {
      await this.cards.remove(c);
      this.ui.success('Tarjeta eliminada');
      await this.router.navigateByUrl('/app/cards', { replaceUrl: true });
    } catch (e) {
      this.ui.error(friendlyError(e));
    }
  }

  go(kind: 'qr' | 'pay'): void {
    this.router.navigate(['/card', this.cardId(), kind]);
  }
}
