import { Component, ElementRef, Input, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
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
    <div class="tilt" #tiltEl>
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
      <div class="foil"></div>
      <div class="irid"></div>
      <div class="rim"></div>
    </div>
    </div>
  `,
  styles: [
    `
      :host {
        --rx: 0deg;
        --ry: 0deg;
        --tz: 0px;
        --s: 1;
        --h: 0;
        --mx: 0.5;
        display: block;
        touch-action: pan-y;
        filter: drop-shadow(0 calc(8px + 26px * var(--h)) calc(16px + 34px * var(--h)) rgba(30, 27, 75, calc(0.28 + 0.32 * var(--h))));
        transition: filter 0.25s ease;
      }
      .tilt {
        perspective: 1500px;
      }
      .card {
        transform: translateZ(var(--tz)) rotateX(var(--rx)) rotateY(var(--ry)) scale(var(--s));
        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform;
      }
      .foil,
      .irid,
      .rim {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
      }
      .foil {
        background: linear-gradient(102deg, transparent 36%, rgba(255, 255, 255, 0.28) 46%, rgba(255, 255, 255, 0.62) 50%, rgba(255, 255, 255, 0.28) 54%, transparent 64%);
        background-size: 260% 100%;
        background-position-x: calc(var(--mx) * 100%);
        mix-blend-mode: screen;
        opacity: calc(0.85 * var(--h));
        transition: opacity 0.25s ease;
      }
      .irid {
        background: linear-gradient(115deg, rgba(139, 92, 246, 0.55) 0%, transparent 20%, rgba(236, 72, 153, 0.4) 38%, transparent 50%, rgba(245, 158, 11, 0.4) 62%, transparent 80%, rgba(34, 211, 238, 0.5) 100%);
        mix-blend-mode: color-dodge;
        opacity: calc(0.7 * var(--h));
        transition: opacity 0.3s ease;
      }
      .rim {
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, calc(0.5 * var(--h))), inset 0 0 calc(18px * var(--h)) rgba(255, 255, 255, calc(0.18 * var(--h)));
      }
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
export class CardVisualComponent implements OnInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private cleanup: (() => void)[] = [];

  @ViewChild('tiltEl', { static: true }) tiltEl!: ElementRef<HTMLElement>;
  @Input() tilt = true;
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

  ngOnInit(): void {
    if (!this.tilt || typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = this.host.nativeElement;
    const box = el;
    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
    let startX = 0;
    let startY = 0;

    const set = (rx: number, ry: number, tz: number, scale: number, h: number, mx?: number) => {
      box.style.setProperty('--rx', `${rx}deg`);
      box.style.setProperty('--ry', `${ry}deg`);
      box.style.setProperty('--tz', `${tz}px`);
      box.style.setProperty('--s', String(scale));
      box.style.setProperty('--h', String(h));
      if (mx !== undefined) box.style.setProperty('--mx', String(mx));
    };
    const reset = () => set(0, 0, 0, 1, 0, 0.5);

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const mx = clamp((e.clientX - r.left) / r.width, 0, 1);
      let sx: number;
      let sy: number;
      if (e.pointerType === 'touch') {
        sx = clamp((e.clientX - startX) / (r.width * 0.55), -1, 1);
        sy = clamp((e.clientY - startY) / (r.height * 0.55), -1, 1);
      } else {
        sx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
        sy = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      }
      set(-9 * sy, 13 * sx, 46, 1.05, 1, mx);
    };
    const down = (e: PointerEvent) => {
      startX = e.clientX;
      startY = e.clientY;
      move(e);
    };
    const hide = () => {
      if (document.hidden) reset();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') reset();
    };

    this.zone.runOutsideAngular(() => {
      const on = <T extends EventTarget>(t: T, type: string, fn: EventListener) => {
        t.addEventListener(type, fn, { passive: true });
        this.cleanup.push(() => t.removeEventListener(type, fn));
      };
      on(el, 'pointerenter', ((e: PointerEvent) => e.pointerType !== 'touch' && move(e)) as EventListener);
      on(el, 'pointermove', move as EventListener);
      on(el, 'pointerdown', down as EventListener);
      on(el, 'pointerleave', reset);
      on(el, 'pointercancel', reset);
      on(el, 'pointerup', ((e: PointerEvent) => e.pointerType === 'touch' && reset()) as EventListener);
      on(window, 'blur', reset);
      on(document, 'visibilitychange', hide);
      on(window, 'keydown', key as EventListener);
    });
  }

  ngOnDestroy(): void {
    this.cleanup.forEach((fn) => fn());
    this.cleanup = [];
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
