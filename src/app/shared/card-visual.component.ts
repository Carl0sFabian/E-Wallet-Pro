import { Component, Input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { snowOutline, star, wifiOutline } from 'ionicons/icons';
import { CardBrand, CardTheme } from '../core/models/models';
import { BRAND_LABEL, formatCard, maskCard, themeGradient } from '../core/utils/card.utils';

@Component({
  selector: 'app-card-visual',
  standalone: true,
  imports: [IonIcon],
  template: `
    <div class="card" [class.compact]="compact" [class.frozen]="frozen" [style.background]="gradient">
      <div class="shine"></div>
      <div class="top">
        <span class="issuer">{{ issuer || 'Banco' }}</span>
        <span class="icons">
          @if (favorite) {
            <ion-icon name="star" class="fav"></ion-icon>
          }
          <ion-icon name="wifi-outline" class="nfc"></ion-icon>
        </span>
      </div>
      <div class="chip"></div>
      <div class="number">{{ revealed ? formatted : masked }}</div>
      <div class="bottom">
        <div>
          <small>Titular</small>
          <strong>{{ holder || 'NOMBRE APELLIDO' }}</strong>
        </div>
        <div>
          <small>Vence</small>
          <strong>{{ expiry || 'MM/AA' }}</strong>
        </div>
        <div class="brand">
          @if (brand === 'mastercard') {
            <span class="mc"><i></i><i></i></span>
          } @else {
            <em>{{ label }}</em>
          }
        </div>
      </div>
      @if (frozen) {
        <div class="freeze">
          <ion-icon name="snow-outline"></ion-icon>
          <span>Congelada</span>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .card {
        position: relative;
        overflow: hidden;
        border-radius: 24px;
        padding: 22px 22px 18px;
        color: #fff;
        aspect-ratio: 1.586;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        box-shadow: 0 14px 30px rgba(30, 27, 75, 0.28);
        width: 100%;
      }
      .card.compact {
        padding: 16px 18px 14px;
        border-radius: 20px;
      }
      .shine {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at 85% -10%, rgba(255, 255, 255, 0.35), transparent 55%);
        pointer-events: none;
      }
      .top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-weight: 700;
        letter-spacing: 0.3px;
      }
      .icons {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .fav {
        color: #fbbf24;
      }
      .nfc {
        transform: rotate(90deg);
        opacity: 0.9;
      }
      .chip {
        width: 44px;
        height: 32px;
        border-radius: 8px;
        background: linear-gradient(135deg, #fde68a, #f59e0b);
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
      }
      .number {
        font-size: clamp(16px, 5.2vw, 22px);
        font-weight: 600;
        letter-spacing: 2px;
        font-variant-numeric: tabular-nums;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
      }
      .compact .number {
        font-size: clamp(14px, 4.4vw, 18px);
      }
      .bottom {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 10px;
      }
      small {
        display: block;
        font-size: 9px;
        text-transform: uppercase;
        letter-spacing: 1px;
        opacity: 0.75;
      }
      strong {
        font-size: 13px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        display: block;
        max-width: 150px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .brand em {
        font-style: italic;
        font-weight: 800;
        font-size: 18px;
        letter-spacing: 0.5px;
      }
      .mc {
        display: inline-flex;
      }
      .mc i {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: #ef4444;
        opacity: 0.92;
      }
      .mc i + i {
        background: #f59e0b;
        margin-left: -11px;
        mix-blend-mode: screen;
      }
      .frozen {
        filter: saturate(0.5);
      }
      .freeze {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font-weight: 800;
        font-size: 18px;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(2px);
      }
      .freeze ion-icon {
        font-size: 26px;
      }
    `
  ]
})
export class CardVisualComponent {
  @Input() issuer = '';
  @Input() holder = '';
  @Input() number = '';
  @Input() expiry = '';
  @Input() brand: CardBrand = 'other';
  @Input() theme: CardTheme = 'indigo';
  @Input() frozen = false;
  @Input() favorite = false;
  @Input() revealed = false;
  @Input() compact = false;

  constructor() {
    addIcons({ snowOutline, star, wifiOutline });
  }

  get gradient(): string {
    return themeGradient(this.theme);
  }
  get masked(): string {
    return maskCard(this.number);
  }
  get formatted(): string {
    return formatCard(this.number);
  }
  get label(): string {
    return BRAND_LABEL[this.brand];
  }
}
