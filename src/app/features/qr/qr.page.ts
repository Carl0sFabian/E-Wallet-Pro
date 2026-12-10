import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { downloadOutline, shareOutline } from 'ionicons/icons';
import * as QRCode from 'qrcode';
import { CardsService } from '../../core/services/cards.service';
import { UiService } from '../../core/services/ui.service';
import { lastFour } from '../../core/utils/card.utils';
import { EmptyStateComponent } from '../../shared/empty-state.component';

@Component({
  selector: 'app-qr',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent, EmptyStateComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button [defaultHref]="'/card/' + id" text=""></ion-back-button></ion-buttons>
        <ion-title>Compartir con QR</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      @if (card(); as c) {
        <div class="page center">
          <div class="qr-box">
            @if (dataUrl()) {
              <img [src]="dataUrl()" alt="Código QR de la tarjeta" width="260" height="260" />
            }
          </div>
          <h2>{{ c.alias }}</h2>
          <p class="page-sub">{{ c.issuer }} · •••• {{ last4() }}</p>
          <div class="banner info">
            <div>
              <strong>Solo datos seguros</strong>
              <p>El QR incluye entidad, titular y los últimos 4 dígitos. Nunca el número completo ni el CVV.</p>
            </div>
          </div>
          <ion-button expand="block" (click)="share()"><ion-icon slot="start" name="share-outline"></ion-icon>Compartir</ion-button>
          @if (!native) {
            <ion-button expand="block" fill="outline" (click)="download()" class="ion-margin-top"><ion-icon slot="start" name="download-outline"></ion-icon>Descargar imagen</ion-button>
          }
        </div>
      } @else {
        <app-empty-state icon="card-outline" title="Tarjeta no encontrada" text="Puede que se haya eliminado."></app-empty-state>
      }
    </ion-content>
  `,
  styles: [
    `
      .center {
        text-align: center;
      }
      .qr-box {
        display: inline-block;
        padding: 18px;
        border-radius: 28px;
        background: #fff;
        box-shadow: var(--app-shadow);
        min-width: 296px;
        min-height: 296px;
      }
      h2 {
        margin: 16px 0 0;
        font-weight: 800;
      }
      .banner {
        text-align: left;
        margin-top: 8px;
      }
    `
  ]
})
export class QrPage implements OnInit {
  @Input() id = '';

  private readonly cards = inject(CardsService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);

  readonly native = Capacitor.isNativePlatform();
  readonly dataUrl = signal('');
  readonly card = computed(() => this.cards.byId(this.id));
  readonly last4 = computed(() => lastFour(this.card()?.number ?? ''));

  constructor() {
    addIcons({ shareOutline, downloadOutline });
  }

  async ngOnInit(): Promise<void> {
    const c = this.card();
    if (!c) {
      setTimeout(() => this.buildLater(), 600);
      return;
    }
    await this.build();
  }

  private async buildLater(): Promise<void> {
    if (this.card()) await this.build();
  }

  private payload(): string {
    const c = this.card()!;
    return JSON.stringify({ v: 1, app: 'ewallet', issuer: c.issuer, holder: c.holder, last4: lastFour(c.number) });
  }

  private async build(): Promise<void> {
    this.dataUrl.set(await QRCode.toDataURL(this.payload(), { width: 520, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1f2937', light: '#ffffff' } }));
  }

  async share(): Promise<void> {
    const c = this.card();
    if (!c) return;
    const text = `Tarjeta ${c.alias} — ${c.issuer} •••• ${this.last4()}`;
    try {
      if ((await Share.canShare()).value) await Share.share({ title: 'E-Wallet', text, dialogTitle: 'Compartir tarjeta' });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        this.ui.success('Datos copiados');
      }
    } catch {
      return;
    }
  }

  download(): void {
    const a = document.createElement('a');
    a.href = this.dataUrl();
    a.download = `ewallet-${this.last4()}.png`;
    a.click();
  }

  back(): void {
    this.router.navigate(['/card', this.id]);
  }
}
