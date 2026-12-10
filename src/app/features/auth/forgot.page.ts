import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { mailOutline } from 'ionicons/icons';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { friendlyError } from '../../core/utils/errors';
import { LogoComponent } from '../../shared/logo.component';

@Component({
  selector: 'app-forgot',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IonContent, IonInput, IonButton, IonIcon, IonSpinner, LogoComponent],
  styleUrl: './auth.styles.scss',
  template: `
    <ion-content [fullscreen]="true">
      <div class="hero">
        <app-logo [size]="72" tagline="Recupera tu contraseña"></app-logo>
      </div>
      <div class="sheet">
        <form class="surface" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <p class="page-sub">Te enviaremos un enlace para crear una contraseña nueva.</p>
          <div class="field">
            <ion-input formControlName="email" type="email" inputmode="email" autocomplete="email" label="Correo" labelPlacement="floating" fill="outline">
              <ion-icon slot="start" name="mail-outline" aria-hidden="true"></ion-icon>
            </ion-input>
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <div class="error-text">Ingresa un correo válido</div>
            }
          </div>
          <ion-button type="submit" expand="block" [disabled]="busy()">
            @if (busy()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              Enviar enlace
            }
          </ion-button>
          <div class="links ion-margin-top">
            <a routerLink="/login">Volver a iniciar sesión</a>
          </div>
        </form>
      </div>
    </ion-content>
  `
})
export class ForgotPage {
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly busy = signal(false);
  readonly form = this.fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]] });

  constructor() {
    addIcons({ mailOutline });
  }

  async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    try {
      await this.auth.sendPasswordReset(this.form.getRawValue().email);
      this.ui.success('Si el correo existe, recibirás un enlace en unos minutos');
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (e) {
      this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }
}
