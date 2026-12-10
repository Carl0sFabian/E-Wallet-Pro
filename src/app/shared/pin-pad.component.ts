import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { backspaceOutline, fingerPrintOutline } from 'ionicons/icons';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

@Component({
  selector: 'app-pin-pad',
  standalone: true,
  imports: [IonIcon],
  template: `
    <div class="dots" [class.shake]="shake()" aria-live="polite">
      @for (i of slots; track i) {
        <span class="dot" [class.filled]="i < value().length"></span>
      }
    </div>
    <div class="msg" [class.error]="isError">{{ message }}</div>
    <div class="grid">
      @for (n of keys; track n) {
        <button type="button" class="key" [disabled]="disabled" (click)="press(n)">{{ n }}</button>
      }
      <button type="button" class="key ghost" [disabled]="disabled || !showBiometric" (click)="biometric.emit()" aria-label="Usar huella">
        @if (showBiometric) {
          <ion-icon name="finger-print-outline"></ion-icon>
        }
      </button>
      <button type="button" class="key" [disabled]="disabled" (click)="press('0')">0</button>
      <button type="button" class="key ghost" [disabled]="disabled" (click)="erase()" aria-label="Borrar">
        <ion-icon name="backspace-outline"></ion-icon>
      </button>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        max-width: 320px;
        margin: 0 auto;
      }
      .dots {
        display: flex;
        justify-content: center;
        gap: 14px;
        margin: 12px 0;
      }
      .dot {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 2px solid var(--ion-color-primary);
        transition: background 0.12s, transform 0.12s;
      }
      .dot.filled {
        background: var(--ion-color-primary);
        transform: scale(1.1);
      }
      .shake {
        animation: shake 0.35s;
      }
      .msg {
        min-height: 22px;
        text-align: center;
        font-size: 14px;
        color: var(--ion-color-medium);
        margin-bottom: 14px;
      }
      .msg.error {
        color: var(--ion-color-danger);
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 14px;
      }
      .key {
        height: 64px;
        border: 0;
        border-radius: 20px;
        font-size: 24px;
        font-weight: 600;
        color: var(--ion-text-color);
        background: var(--ion-item-background);
        box-shadow: var(--app-shadow);
        cursor: pointer;
        font-family: inherit;
      }
      .key:active:not(:disabled) {
        transform: scale(0.95);
        background: var(--ion-color-primary-tint);
        color: #fff;
      }
      .key:disabled {
        opacity: 0.4;
      }
      .key.ghost {
        background: transparent;
        box-shadow: none;
        color: var(--ion-color-primary);
      }
      @keyframes shake {
        20%,
        60% {
          transform: translateX(-8px);
        }
        40%,
        80% {
          transform: translateX(8px);
        }
      }
    `
  ]
})
export class PinPadComponent {
  @Input() length = 6;
  @Input() message = '';
  @Input() isError = false;
  @Input() disabled = false;
  @Input() showBiometric = false;
  @Output() completed = new EventEmitter<string>();
  @Output() biometric = new EventEmitter<void>();

  readonly value = signal('');
  readonly shake = signal(false);
  readonly keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  constructor() {
    addIcons({ backspaceOutline, fingerPrintOutline });
  }

  get slots(): number[] {
    return Array.from({ length: this.length }, (_, i) => i);
  }

  press(digit: string): void {
    if (this.disabled || this.value().length >= this.length) return;
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    this.value.update((v) => v + digit);
    if (this.value().length === this.length) {
      const pin = this.value();
      setTimeout(() => this.completed.emit(pin), 80);
    }
  }

  erase(): void {
    this.value.update((v) => v.slice(0, -1));
  }

  reset(withShake = false): void {
    this.value.set('');
    if (withShake) {
      this.shake.set(true);
      setTimeout(() => this.shake.set(false), 400);
    }
  }
}
