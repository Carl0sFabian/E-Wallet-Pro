import { Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { lockClosedOutline, logoGoogle, mailOutline, personOutline } from 'ionicons/icons';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { friendlyError } from '../../core/utils/errors';
import { isPasswordValid, passwordStrength } from '../../core/utils/password.utils';
import { LogoComponent } from '../../shared/logo.component';

const strongPassword = (c: AbstractControl): ValidationErrors | null => (isPasswordValid(c.value) ? null : { weak: true });
const sameAs = (c: AbstractControl): ValidationErrors | null =>
  c.get('password')?.value === c.get('confirm')?.value ? null : { mismatch: true };

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IonContent, IonInput, IonInputPasswordToggle, IonButton, IonIcon, IonSpinner, LogoComponent],
  styleUrl: './auth.styles.scss',
  template: `
    <ion-content [fullscreen]="true">
      <div class="hero">
        <app-logo [size]="72" tagline="Crea tu cuenta en un minuto"></app-logo>
      </div>
      <div class="sheet">
        <form class="surface" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field">
            <ion-input formControlName="name" autocomplete="name" label="Nombre completo" labelPlacement="floating" fill="outline" maxlength="60">
              <ion-icon slot="start" name="person-outline" aria-hidden="true"></ion-icon>
            </ion-input>
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <div class="error-text">Ingresa tu nombre (mínimo 2 letras)</div>
            }
          </div>
          <div class="field">
            <ion-input formControlName="email" type="email" inputmode="email" autocomplete="email" label="Correo" labelPlacement="floating" fill="outline">
              <ion-icon slot="start" name="mail-outline" aria-hidden="true"></ion-icon>
            </ion-input>
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <div class="error-text">Ingresa un correo válido</div>
            }
          </div>
          <div class="field">
            <ion-input formControlName="password" type="password" autocomplete="new-password" label="Contraseña" labelPlacement="floating" fill="outline">
              <ion-icon slot="start" name="lock-closed-outline" aria-hidden="true"></ion-icon>
              <ion-input-password-toggle slot="end"></ion-input-password-toggle>
            </ion-input>
            <div class="meter">
              @for (i of [1, 2, 3, 4]; track i) {
                <span [style.background]="i <= strength().score ? 'var(--ion-color-' + strength().color + ')' : ''"></span>
              }
            </div>
            <div class="rules">{{ strength().label || 'Mínimo 10 caracteres, con mayúscula, minúscula y número' }}</div>
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <div class="error-text">Mínimo 10 caracteres, con mayúscula, minúscula y número</div>
            }
          </div>
          <div class="field">
            <ion-input formControlName="confirm" type="password" autocomplete="new-password" label="Repite la contraseña" labelPlacement="floating" fill="outline">
              <ion-icon slot="start" name="lock-closed-outline" aria-hidden="true"></ion-icon>
            </ion-input>
            @if (form.controls.confirm.touched && form.errors?.['mismatch']) {
              <div class="error-text">Las contraseñas no coinciden</div>
            }
          </div>
          <ion-button type="submit" expand="block" [disabled]="busy()">
            @if (busy()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              Crear cuenta
            }
          </ion-button>
          @if (auth.googleSupported) {
            <div class="or"><span>o</span></div>
            <ion-button expand="block" fill="outline" color="medium" (click)="google()" [disabled]="busy()">
              <ion-icon slot="start" name="logo-google"></ion-icon>
              Registrarme con Google
            </ion-button>
          }
          <div class="links ion-margin-top">
            <span>¿Ya tienes cuenta?</span>
            <a routerLink="/login">Inicia sesión</a>
          </div>
        </form>
      </div>
    </ion-content>
  `
})
export class RegisterPage {
  readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly busy = signal(false);
  readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, strongPassword]],
      confirm: ['', Validators.required]
    },
    { validators: sameAs }
  );
  private readonly pwd = signal('');
  readonly strength = computed(() => passwordStrength(this.pwd()));

  constructor() {
    addIcons({ personOutline, mailOutline, lockClosedOutline, logoGoogle });
    this.form.controls.password.valueChanges.subscribe((v) => this.pwd.set(v));
  }

  async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    try {
      const { name, email, password } = this.form.getRawValue();
      await this.auth.signUp(name, email, password);
      await this.router.navigateByUrl('/setup-pin', { replaceUrl: true });
      this.ui.success('Cuenta creada. Revisa tu correo para verificarla');
    } catch (e) {
      this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }

  async google(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.auth.signInWithGoogle();
      await this.router.navigateByUrl('/app/cards', { replaceUrl: true });
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }
}
