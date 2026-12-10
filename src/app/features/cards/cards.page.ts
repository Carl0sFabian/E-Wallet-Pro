import { CountUpDirective } from '../../shared/count-up.directive';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline, qrCodeOutline, warningOutline } from 'ionicons/icons';
import { AuthService } from '../../core/services/auth.service';
import { CardsService } from '../../core/services/cards.service';
import { daysToExpiry } from '../../core/utils/card.utils';
import { CardVisualComponent } from '../../shared/card-visual.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LogoComponent } from '../../shared/logo.component';
import { CardFormComponent } from './card-form.component';

@Component({
  selector: 'app-cards',
  standalone: true,
  imports: [
    CountUpDirective,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonFab,
    IonFabButton,
    IonSearchbar,
    IonRefresher,
    IonRefresherContent,
    CardVisualComponent,
    EmptyStateComponent,
    LogoComponent
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title><app-logo [size]="30" [inline]="true" [showName]="false"></app-logo>&nbsp; E-Wallet</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="goScan()" aria-label="Escanear QR"><ion-icon slot="icon-only" name="qr-code-outline"></ion-icon></ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="$event.target.complete()">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>
      <div class="page">
        <h1 class="page-title">Hola, {{ firstName() }}</h1>
        <p class="page-sub">Tus tarjetas, seguras y a un toque</p>

        @if (!cards.loading() && cards.cards().length) {
          <div class="stat-row">
            <div class="stat"><strong [appCountUp]="cards.cards().length">0</strong><span>Tarjetas</span></div>
            <div class="stat"><strong [appCountUp]="cards.active()">0</strong><span>Activas</span></div>
            <div class="stat"><strong [appCountUp]="cards.frozen()">0</strong><span>Congeladas</span></div>
          </div>
        }

        @if (!auth.user()?.emailVerified && auth.mode === 'firebase') {
          <div class="banner info">
            <ion-icon name="warning-outline"></ion-icon>
            <div>
              <strong>Verifica tu correo</strong>
              <p>Te enviamos un enlace. <a (click)="resend()">Reenviar</a></p>
            </div>
          </div>
        }

        @if (cards.expiringSoon().length) {
          <div class="banner">
            <ion-icon name="warning-outline"></ion-icon>
            <div>
              <strong>Tarjetas por vencer</strong>
              <p>{{ expiringText() }}</p>
            </div>
          </div>
        }

        @if (cards.error()) {
          <div class="banner danger">
            <ion-icon name="warning-outline"></ion-icon>
            <div>
              <strong>No pudimos cargar tus tarjetas</strong>
              <p>{{ cards.error() }}</p>
            </div>
          </div>
        }

        @if (cards.cards().length > 3) {
          <ion-searchbar [debounce]="150" placeholder="Buscar tarjeta" (ionInput)="query.set(($any($event.target).value || '').toString().toLowerCase())"></ion-searchbar>
        }

        @if (cards.loading()) {
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
        } @else {
          @for (c of filtered(); track c.id) {
            <button type="button" class="card-btn" (click)="open(c.id)" [attr.aria-label]="'Abrir ' + c.alias">
              <div class="alias">{{ c.alias }}</div>
              <app-card-visual [issuer]="c.issuer" [holder]="c.holder" [number]="c.number" [expiry]="c.expiry" [brand]="c.brand" [theme]="c.theme" [frozen]="c.frozen" [favorite]="c.favorite" [compact]="true"></app-card-visual>
            </button>
          } @empty {
            @if (!cards.cards().length && !cards.error()) {
              <app-empty-state icon="card-outline" title="Aún no tienes tarjetas" text="Agrega tu primera tarjeta. Guardamos solo lo necesario y nunca el CVV.">
                <ion-button (click)="add()"><ion-icon slot="start" name="add-outline"></ion-icon>Agregar tarjeta</ion-button>
              </app-empty-state>
            } @else if (query()) {
              <app-empty-state icon="card-outline" title="Sin resultados" text="Prueba con otro nombre o entidad."></app-empty-state>
            }
          }
        }
      </div>
      <ion-fab vertical="bottom" horizontal="end" slot="fixed">
        <ion-fab-button (click)="add()" aria-label="Agregar tarjeta"><ion-icon name="add-outline"></ion-icon></ion-fab-button>
      </ion-fab>
    </ion-content>
  `,
  styles: [
    `
      .card-btn {
        display: block;
        width: 100%;
        padding: 0;
        margin: 0 0 18px;
        border: 0;
        background: transparent;
        text-align: left;
        cursor: pointer;
        font: inherit;
        color: inherit;
      }
      .alias {
        font-weight: 700;
        margin: 0 4px 8px;
      }
      ion-fab-button {
        --background: var(--app-gradient);
        --color: #fff;
      }
      ion-searchbar {
        padding: 0 0 10px;
      }
      a {
        color: var(--ion-color-primary);
        font-weight: 700;
        cursor: pointer;
      }
    `
  ]
})
export class CardsPage {
  readonly cards = inject(CardsService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly modal = inject(ModalController);

  readonly query = signal('');
  readonly filtered = computed(() => {
    const q = this.query().trim();
    return q ? this.cards.cards().filter((c) => `${c.alias} ${c.issuer} ${c.holder}`.toLowerCase().includes(q)) : this.cards.cards();
  });
  readonly firstName = computed(() => (this.auth.user()?.displayName || 'bienvenido').split(' ')[0]);
  readonly expiringText = computed(() =>
    this.cards
      .expiringSoon()
      .map((c) => {
        const d = daysToExpiry(c.expiry) ?? 0;
        return `${c.alias}: ${d < 0 ? 'vencida' : d === 0 ? 'vence hoy' : `vence en ${d} días`}`;
      })
      .join(' · ')
  );

  constructor() {
    addIcons({ addOutline, qrCodeOutline, warningOutline });
  }

  open(id: string): void {
    this.router.navigate(['/card', id]);
  }

  goScan(): void {
    this.router.navigateByUrl('/scan');
  }

  async add(): Promise<void> {
    const m = await this.modal.create({ component: CardFormComponent });
    await m.present();
  }

  resend(): void {
    this.auth.resendVerification().catch(() => undefined);
  }
}
