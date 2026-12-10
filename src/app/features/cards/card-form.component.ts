import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';
import { Card } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { CardsService } from '../../core/services/cards.service';
import { UiService } from '../../core/services/ui.service';
import { THEMES, detectBrand, formatCard, isExpiryValid, isLuhnValid, normalizeExpiry, onlyDigits } from '../../core/utils/card.utils';
import { friendlyError } from '../../core/utils/errors';
import { CardVisualComponent } from '../../shared/card-visual.component';

const cardNumber = (c: AbstractControl): ValidationErrors | null => (isLuhnValid(c.value) ? null : { card: true });
const expiry = (c: AbstractControl): ValidationErrors | null => (isExpiryValid(c.value) ? null : { expiry: true });

@Component({
  selector: 'app-card-form',
  standalone: true,
  imports: [ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonInput, IonToggle, IonSpinner, CardVisualComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ card ? 'Editar tarjeta' : 'Nueva tarjeta' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="close()" aria-label="Cerrar"><ion-icon slot="icon-only" name="close-outline"></ion-icon></ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <form class="page" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <app-card-visual
          [issuer]="v().issuer"
          [holder]="v().holder"
          [number]="v().number"
          [expiry]="v().expiry"
          [brand]="brand()"
          [theme]="v().theme"
          [favorite]="v().favorite"
          [revealed]="true"
        ></app-card-visual>

        <div class="section-label">Datos de la tarjeta</div>
        <div class="field">
          <ion-input formControlName="number" inputmode="numeric" autocomplete="off" label="Número de tarjeta" labelPlacement="floating" fill="outline" maxlength="23" (ionInput)="onNumber($event)"></ion-input>
          @if (c.number.touched && c.number.invalid) {
            <div class="error-text">Número de tarjeta inválido</div>
          }
        </div>
        <div class="field">
          <ion-input formControlName="expiry" inputmode="numeric" autocomplete="off" label="Vencimiento (MM/AA)" labelPlacement="floating" fill="outline" maxlength="5" (ionInput)="onExpiry($event)"></ion-input>
          @if (c.expiry.touched && c.expiry.invalid) {
            <div class="error-text">Fecha inválida o tarjeta vencida</div>
          }
        </div>
        <div class="field">
          <ion-input formControlName="holder" autocomplete="off" label="Titular" labelPlacement="floating" fill="outline" maxlength="40"></ion-input>
          @if (c.holder.touched && c.holder.invalid) {
            <div class="error-text">Ingresa el nombre del titular</div>
          }
        </div>
        <div class="field">
          <ion-input formControlName="issuer" autocomplete="off" label="Entidad (banco o emisor)" labelPlacement="floating" fill="outline" maxlength="40"></ion-input>
          @if (c.issuer.touched && c.issuer.invalid) {
            <div class="error-text">Ingresa la entidad</div>
          }
        </div>
        <div class="field">
          <ion-input formControlName="alias" autocomplete="off" label="Alias (ej. Sueldo, Viajes)" labelPlacement="floating" fill="outline" maxlength="30"></ion-input>
          @if (c.alias.touched && c.alias.invalid) {
            <div class="error-text">Ponle un alias</div>
          }
        </div>

        <div class="section-label">Color</div>
        <div class="swatches">
          @for (t of themes; track t.id) {
            <button type="button" class="swatch" [class.on]="v().theme === t.id" [style.background]="'linear-gradient(135deg,' + t.from + ',' + t.to + ')'" (click)="c.theme.setValue(t.id)" [attr.aria-label]="t.label"></button>
          }
        </div>

        <label class="fav">
          <span>Marcar como favorita</span>
          <ion-toggle [checked]="v().favorite" (ionChange)="c.favorite.setValue($event.detail.checked)"></ion-toggle>
        </label>

        <ion-button type="submit" expand="block" [disabled]="busy()">
          @if (busy()) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            {{ card ? 'Guardar cambios' : 'Guardar tarjeta' }}
          }
        </ion-button>
        <p class="note">Nunca guardamos el código de seguridad (CVV).</p>
      </form>
    </ion-content>
  `,
  styles: [
    `
      .swatches {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .swatch {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 3px solid transparent;
        cursor: pointer;
      }
      .swatch.on {
        border-color: var(--ion-text-color);
        transform: scale(1.1);
      }
      .fav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        border-radius: 16px;
        background: var(--ion-item-background);
        margin-bottom: 18px;
      }
      .note {
        text-align: center;
        font-size: 12px;
        color: var(--ion-color-medium);
      }
    `
  ]
})
export class CardFormComponent implements OnInit {
  private readonly modal = inject(ModalController);
  private readonly cards = inject(CardsService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly fb = inject(FormBuilder);

  @Input() card?: Card;

  readonly themes = THEMES;
  readonly busy = signal(false);
  readonly form = this.fb.nonNullable.group({
    number: ['', [Validators.required, cardNumber]],
    expiry: ['', [Validators.required, expiry]],
    holder: ['', [Validators.required, Validators.minLength(2)]],
    issuer: ['', [Validators.required, Validators.minLength(2)]],
    alias: ['', [Validators.required, Validators.minLength(2)]],
    theme: ['indigo' as Card['theme']],
    favorite: [false]
  });
  readonly v = signal(this.form.getRawValue());
  readonly brand = computed(() => detectBrand(this.v().number));

  constructor() {
    addIcons({ closeOutline });
    this.form.valueChanges.subscribe(() => this.v.set(this.form.getRawValue()));
  }

  get c() {
    return this.form.controls;
  }

  ngOnInit(): void {
    if (this.card) {
      const k = this.card;
      this.form.setValue({
        number: formatCard(k.number),
        expiry: k.expiry,
        holder: k.holder,
        issuer: k.issuer,
        alias: k.alias,
        theme: k.theme,
        favorite: k.favorite
      });
    } else {
      this.c.holder.setValue((this.auth.user()?.displayName ?? '').toUpperCase());
    }
    this.v.set(this.form.getRawValue());
  }

  onNumber(ev: Event): void {
    const value = formatCard(String((ev as CustomEvent).detail?.value ?? ''));
    if (value !== this.c.number.value) this.c.number.setValue(value);
  }

  onExpiry(ev: Event): void {
    const value = normalizeExpiry(String((ev as CustomEvent).detail?.value ?? ''));
    if (value !== this.c.expiry.value) this.c.expiry.setValue(value);
  }

  async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    try {
      const f = this.form.getRawValue();
      const number = onlyDigits(f.number);
      const input = {
        alias: f.alias.trim(),
        holder: f.holder.trim().toUpperCase(),
        issuer: f.issuer.trim(),
        brand: detectBrand(number),
        number,
        expiry: f.expiry,
        theme: f.theme,
        favorite: f.favorite,
        frozen: this.card?.frozen ?? false
      };
      if (this.card) await this.cards.update(this.card.id, input);
      else await this.cards.create(input);
      this.ui.success(this.card ? 'Tarjeta actualizada' : 'Tarjeta guardada');
      await this.modal.dismiss(true);
    } catch (e) {
      this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }

  close(): void {
    this.modal.dismiss(false);
  }
}
