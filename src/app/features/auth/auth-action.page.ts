import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircle, checkmarkCircle, lockClosedOutline, mailOpenOutline } from 'ionicons/icons';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { friendlyError } from '../../core/utils/errors';
import { isPasswordValid } from '../../core/utils/password.utils';
import { LogoComponent } from '../../shared/logo.component';

const strongPassword = (c: AbstractControl): ValidationErrors | null => (isPasswordValid(c.value) ? null : { weak: true });

type State = 'loading' | 'verified' | 'reset' | 'reset-done' | 'error';

@Component({
  selector: 'app-auth-action',
  standalone: true,
  imports: [ReactiveFormsModule, IonContent, IonButton, IonIcon, IonSpinner, IonInput, IonInputPasswordToggle, LogoComponent],
  styleUrl: './auth.styles.scss',
  styles: [
    `
      .card {
        text-align: center;
        padding: 32px 22px 26px;
      }
      .badge {
        width: 84px;
        height: 84px;
        border-radius: 50%;
        margin: 0 auto 18px;
        display: grid;
        place-items: center;
        font-size: 46px;
        animation: pop 0.45s cubic-bezier(0.2, 1.4, 0.4, 1);
      }
      .badge.ok {
        color: var(--ion-color-success);
        background: color-mix(in srgb, var(--ion-color-success) 14%, transparent);
      }
      .badge.bad {
        color: var(--ion-color-danger);
        background: color-mix(in srgb, var(--ion-color-danger) 14%, transparent);
      }
      .badge.wait {
        color: var(--ion-color-primary);
        background: color-mix(in srgb, var(--ion-color-primary) 14%, transparent);
      }
      h2 {
        margin: 0 0 8px;
        font-size: 22px;
        font-weight: 800;
      }
      p {
        margin: 0 0 22px;
        color: var(--ion-color-medium);
        line-height: 1.5;
      }
      form {
        text-align: left;
      }
      @keyframes pop {
        from {
          transform: scale(0.4);
          opacity: 0;
        }
        to {
          transform: scale(1);
          opacity: 1;
        }
      }
    `
  ],
  template: `
    <ion-content [fullscreen]="true">
      <div class="hero">
        <app-logo [size]="72" tagline="Tus tarjetas, seguras y a un toque"></app-logo>
      </div>
      <div class="sheet">
        <div class="surface card">
          @switch (state()) {
            @case ('loading') {
              <div class="badge wait"><ion-spinner name="crescent"></ion-spinner></div>
              <h2>Un momento…</h2>
              <p>Estamos validando tu enlace.</p>
            }
            @case ('verified') {
              <div class="badge ok"><ion-icon name="checkmark-circle"></ion-icon></div>
              <h2>¡Correo verificado!</h2>
              <p>Tu cuenta quedó confirmada. Ya puedes usar E-Wallet con total seguridad.</p>
              <ion-button expand="block" (click)="continue()">{{ auth.user() ? 'Ir a mis tarjetas' : 'Iniciar sesión' }}</ion-button>
            }
            @case ('reset') {
              <div class="badge wait"><ion-icon name="lock-closed-outline"></ion-icon></div>
              <h2>Crea tu nueva contraseña</h2>
              <p>Para la cuenta {{ email() }}</p>
              <form [formGroup]="form" (ngSubmit)="submitReset()" novalidate>
                <div class="field">
                  <ion-input formControlName="password" type="password" autocomplete="new-password" label="Contraseña nueva" labelPlacement="floating" fill="outline">
                    <ion-input-password-toggle slot="end"></ion-input-password-toggle>
                  </ion-input>
                  @if (form.controls.password.touched && form.controls.password.invalid) {
                    <div class="error-text">Mínimo 10 caracteres con mayúscula, minúscula y número</div>
                  }
                </div>
                <ion-button type="submit" expand="block" [disabled]="busy()">
                  @if (busy()) {
                    <ion-spinner name="crescent"></ion-spinner>
                  } @else {
                    Guardar contraseña
                  }
                </ion-button>
              </form>
            }
            @case ('reset-done') {
              <div class="badge ok"><ion-icon name="checkmark-circle"></ion-icon></div>
              <h2>Contraseña actualizada</h2>
              <p>Ya puedes iniciar sesión con tu nueva contraseña.</p>
              <ion-button expand="block" (click)="goLogin()">Iniciar sesión</ion-button>
            }
            @case ('error') {
              <div class="badge bad"><ion-icon name="alert-circle"></ion-icon></div>
              <h2>Enlace no válido</h2>
              <p>{{ message() }}</p>
              <ion-button expand="block" fill="outline" (click)="goLogin()">Volver al inicio</ion-button>
            }
          }
        </div>
      </div>
    </ion-content>
  `
})
export class AuthActionPage implements OnInit {
  @Input() mode?: string;
  @Input() oobCode?: string;

  readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly state = signal<State>('loading');
  readonly message = signal('El enlace venció o ya fue usado. Solicita uno nuevo desde la app.');
  readonly email = signal('');
  readonly busy = signal(false);
  readonly form = this.fb.nonNullable.group({ password: ['', [Validators.required, strongPassword]] });

  constructor() {
    addIcons({ alertCircle, checkmarkCircle, lockClosedOutline, mailOpenOutline });
  }

  async ngOnInit(): Promise<void> {
    const code = this.oobCode;
    if (!code || !this.mode) return this.fail('El enlace está incompleto.');
    try {
      if (this.mode === 'verifyEmail') {
        await this.auth.applyEmailVerification(code);
        await this.auth.refreshUser().catch(() => undefined);
        this.state.set('verified');
      } else if (this.mode === 'resetPassword') {
        this.email.set(await this.auth.checkResetCode(code));
        this.state.set('reset');
      } else {
        this.fail('Esta acción no es compatible.');
      }
    } catch (e) {
      this.fail(friendlyError(e));
    }
  }

  async submitReset(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy() || !this.oobCode) return;
    this.busy.set(true);
    try {
      await this.auth.confirmReset(this.oobCode, this.form.getRawValue().password);
      this.state.set('reset-done');
    } catch (e) {
      this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }

  continue(): void {
    this.router.navigateByUrl(this.auth.user() ? '/app/cards' : '/login', { replaceUrl: true });
  }

  goLogin(): void {
    this.router.navigateByUrl(this.auth.user() ? '/app/cards' : '/login', { replaceUrl: true });
  }

  private fail(msg: string): void {
    this.message.set(msg);
    this.state.set('error');
  }
}
