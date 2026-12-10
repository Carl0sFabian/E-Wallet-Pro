import { Component, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { BarcodeFormat, BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { FormsModule } from '@angular/forms';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonTextarea, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { scanOutline } from 'ionicons/icons';
import { UiService } from '../../core/services/ui.service';

interface ScanResult {
  kind: 'card' | 'link' | 'text';
  title: string;
  lines: string[];
  url?: string;
}

@Component({
  selector: 'app-scan',
  standalone: true,
  imports: [FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent, IonTextarea],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/app/cards" text=""></ion-back-button></ion-buttons>
        <ion-title>Escanear QR</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        @if (native) {
          <ion-button expand="block" (click)="scan()"><ion-icon slot="start" name="scan-outline"></ion-icon>Abrir cámara</ion-button>
        } @else {
          <div class="banner info"><div><strong>Escáner solo en la app móvil</strong><p>En la web puedes pegar el contenido del QR.</p></div></div>
          <ion-textarea [(ngModel)]="pasted" label="Contenido del QR" labelPlacement="floating" fill="outline" rows="4"></ion-textarea>
          <ion-button expand="block" class="ion-margin-top" (click)="parse(pasted)">Interpretar</ion-button>
        }
        @if (result(); as r) {
          <div class="surface result">
            <h3>{{ r.title }}</h3>
            @for (l of r.lines; track l) {
              <p>{{ l }}</p>
            }
            @if (r.url) {
              <ion-button expand="block" fill="outline" (click)="open(r.url)">Abrir enlace</ion-button>
            }
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .result {
        margin-top: 18px;
      }
      h3 {
        margin: 0 0 8px;
        font-weight: 800;
      }
      p {
        margin: 2px 0;
        word-break: break-word;
      }
    `
  ]
})
export class ScanPage {
  private readonly ui = inject(UiService);
  readonly native = Capacitor.isNativePlatform();
  readonly result = signal<ScanResult | null>(null);
  pasted = '';

  constructor() {
    addIcons({ scanOutline });
  }

  async scan(): Promise<void> {
    try {
      const support = await BarcodeScanner.isSupported();
      if (!support.supported) throw new Error('unsupported');
      if (Capacitor.getPlatform() === 'android') {
        const mod = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
        if (!mod.available) await BarcodeScanner.installGoogleBarcodeScannerModule();
      }
      const { barcodes } = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] });
      if (barcodes.length) this.parse(barcodes[0].rawValue);
    } catch {
      this.ui.error('No se pudo usar el escáner en este dispositivo');
    }
  }

  parse(raw: string): void {
    const text = (raw || '').trim();
    if (!text) return;
    try {
      const data = JSON.parse(text);
      if (data?.app === 'ewallet') {
        this.result.set({
          kind: 'card',
          title: 'Tarjeta de E-Wallet',
          lines: [`Entidad: ${String(data.issuer).slice(0, 60)}`, `Titular: ${String(data.holder).slice(0, 60)}`, `Terminada en •••• ${String(data.last4).slice(0, 4)}`]
        });
        return;
      }
    } catch {
      /* texto plano */
    }
    try {
      const url = new URL(text);
      if (url.protocol === 'https:') {
        this.result.set({ kind: 'link', title: 'Enlace seguro (https)', lines: [`Sitio: ${url.hostname}`], url: url.toString() });
        return;
      }
      this.result.set({ kind: 'text', title: 'Enlace no seguro', lines: ['Solo abrimos enlaces https. Contenido: ' + text.slice(0, 120)] });
      return;
    } catch {
      this.result.set({ kind: 'text', title: 'Texto escaneado', lines: [text.slice(0, 200)] });
    }
  }

  async open(url: string): Promise<void> {
    const host = new URL(url).hostname;
    if (await this.ui.confirm('Abrir enlace', `Vas a abrir ${host}. ¿Continuar?`, 'Abrir')) window.open(url, '_blank', 'noopener,noreferrer');
  }
}
