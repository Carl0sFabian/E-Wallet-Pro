import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { lockClosedOutline, logInOutline, logoGoogle, mailOutline } from 'ionicons/icons';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { friendlyError } from '../../core/utils/errors';
import { LogoComponent } from '../../shared/logo.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IonContent, IonInput, IonInputPasswordToggle, IonButton, IonIcon, IonSpinner, LogoComponent],
  styleUrl: './auth.styles.scss',
  template: `
    <ion-content [fullscreen]="true">
      <div class="hero">
        <app-logo [size]="84" tagline="Tus tarjetas, seguras y a un toque"></app-logo>
      </div>
      <div class="sheet">
        <form class="surface" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field">
            <ion-input
              formControlName="email"
              type="email"
              inputmode="email"
              autocomplete="email"
              label="Correo"
              labelPlacement="floating"
              fill="outline"
            >
              <ion-icon slot="start" name="mail-outline" aria-hidden="true"></ion-icon>
            </ion-input>
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <div class="error-text">Ingresa un correo válido</div>
            }
          </div>
          <div class="field">
            <ion-input
              formControlName="password"
              type="password"
              autocomplete="current-password"
              label="Contraseña"
              labelPlacement="floating"
              fill="outline"
            >
              <ion-icon slot="start" name="lock-closed-outline" aria-hidden="true"></ion-icon>
              <ion-input-password-toggle slot="end"></ion-input-password-toggle>
            </ion-input>
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <div class="error-text">La contraseña es requerida</div>
            }
          </div>
          <div class="links">
            <span></span>
            <a routerLink="/forgot">¿Olvidaste tu contraseña?</a>
          </div>
          <ion-button type="submit" expand="block" [disabled]="busy()">
            @if (busy()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              Ingresar
              <ion-icon slot="end" name="log-in-outline"></ion-icon>
            }
          </ion-button>
          <ion-button expand="block" fill="outline" routerLink="/register" class="ion-margin-top">Crear cuenta</ion-button>
          @if (auth.googleSupported) {
            <div class="or"><span>o</span></div>
            <ion-button expand="block" fill="outline" color="medium" (click)="google()" [disabled]="busy()">
              <ion-icon slot="start" name="logo-google"></ion-icon>
              Continuar con Google
            </ion-button>
          }
        </form>
        @if (auth.mode === 'local') {
          <p class="demo">Modo demo: tus datos se guardan solo en este dispositivo.</p>
        }
      </div>
    </ion-content>
  `
})
export class LoginPage {
  readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly busy = signal(false);
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  constructor() {
    addIcons({ mailOutline, lockClosedOutline, logInOutline, logoGoogle });
  }

  async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.signIn(email, password);
      this.form.reset();
      await this.router.navigateByUrl('/app/cards', { replaceUrl: true });
      if (this.auth.newDeviceAlert()) this.ui.toast('Inicio de sesión desde un dispositivo nuevo', 'warning', 'warning-outline');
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
      if (this.auth.newDeviceAlert()) this.ui.toast('Inicio de sesión desde un dispositivo nuevo', 'warning', 'warning-outline');
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }
}
