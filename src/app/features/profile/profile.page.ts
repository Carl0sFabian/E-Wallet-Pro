import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alertCircleOutline, cameraOutline, checkmarkCircle, createOutline, logOutOutline, mailOutline, phonePortraitOutline, trashOutline } from 'ionicons/icons';
import { AuthService } from '../../core/services/auth.service';
import { CardsService } from '../../core/services/cards.service';
import { SecurityService } from '../../core/services/security.service';
import { UiService } from '../../core/services/ui.service';
import { friendlyError } from '../../core/utils/errors';
import { fileToAvatar } from '../../core/utils/image.utils';
import { isPasswordValid } from '../../core/utils/password.utils';
import { AvatarComponent } from '../../shared/avatar.component';

const strongPassword = (c: AbstractControl): ValidationErrors | null => (isPasswordValid(c.value) ? null : { weak: true });

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonButton, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner, AvatarComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/app/settings" text=""></ion-back-button></ion-buttons>
        <ion-title>Mi perfil</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="surface hero">
          <button class="avatar-btn" type="button" (click)="file.click()" [disabled]="photoBusy()" aria-label="Cambiar foto de perfil">
            <app-avatar [photo]="auth.photo()" [initials]="initials()" [size]="96"></app-avatar>
            <span class="cam"><ion-icon name="camera-outline"></ion-icon></span>
          </button>
          <input #file type="file" accept="image/*" hidden (change)="pickPhoto($event)" />
          <strong class="name">{{ auth.user()?.displayName || 'Sin nombre' }}</strong>
          <span class="mail">{{ auth.user()?.email }}</span>
          <ion-button fill="outline" size="small" (click)="rename()">
            <ion-icon slot="start" name="create-outline"></ion-icon>
            Editar nombre
          </ion-button>
          @if (auth.photo()) {
            <ion-button fill="clear" size="small" color="medium" (click)="removePhoto()">
              <ion-icon slot="start" name="trash-outline"></ion-icon>
              Quitar foto
            </ion-button>
          }
        </div>

        <div class="section-label">Tu cuenta</div>
        <div class="surface rows">
          <div class="row">
            <span>Correo</span>
            <b>{{ auth.user()?.email }}</b>
          </div>
          <div class="row">
            <span>Verificación</span>
            <b [class.ok]="auth.user()?.emailVerified" [class.warn]="!auth.user()?.emailVerified">
              {{ auth.user()?.emailVerified ? 'Correo verificado' : 'Sin verificar' }}
            </b>
          </div>
          <div class="row">
            <span>Inicio de sesión</span>
            <b>{{ auth.usesPassword() ? 'Correo y contraseña' : 'Google' }}</b>
          </div>
          <div class="row">
            <span>Miembro desde</span>
            <b>{{ since() }}</b>
          </div>
          <div class="row">
            <span>Tarjetas guardadas</span>
            <b>{{ cards.cards().length }}</b>
          </div>
        </div>

        @if (!auth.user()?.emailVerified) {
          <div class="surface verify">
            <ion-icon name="alert-circle-outline"></ion-icon>
            <div>
              <strong>Verifica tu correo</strong>
              <p>Te enviamos un enlace. Ábrelo desde tu bandeja (revisa también spam) y luego toca "Ya lo verifiqué".</p>
              <div class="btns">
                <ion-button size="small" fill="outline" [disabled]="wait() > 0 || sending()" (click)="resend()">
                  {{ wait() > 0 ? 'Reenviar en ' + wait() + ' s' : 'Reenviar correo' }}
                </ion-button>
                <ion-button size="small" (click)="refresh()">Ya lo verifiqué</ion-button>
              </div>
            </div>
          </div>
        }

        @if (auth.usesPassword()) {
          <div class="section-label">Contraseña</div>
          <div class="surface">
            @if (!open()) {
              <ion-button expand="block" fill="outline" (click)="open.set(true)">Cambiar contraseña</ion-button>
            } @else {
              <form [formGroup]="form" (ngSubmit)="changePassword()" novalidate>
                <div class="field">
                  <ion-input formControlName="current" type="password" autocomplete="current-password" label="Contraseña actual" labelPlacement="floating" fill="outline">
                    <ion-input-password-toggle slot="end"></ion-input-password-toggle>
                  </ion-input>
                </div>
                <div class="field">
                  <ion-input formControlName="next" type="password" autocomplete="new-password" label="Contraseña nueva" labelPlacement="floating" fill="outline">
                    <ion-input-password-toggle slot="end"></ion-input-password-toggle>
                  </ion-input>
                  @if (form.controls.next.touched && form.controls.next.invalid) {
                    <div class="err">Mínimo 10 caracteres con mayúscula, minúscula y número</div>
                  }
                </div>
                <div class="field">
                  <ion-input formControlName="again" type="password" autocomplete="new-password" label="Repite la nueva" labelPlacement="floating" fill="outline">
                    <ion-input-password-toggle slot="end"></ion-input-password-toggle>
                  </ion-input>
                  @if (form.controls.again.touched && form.controls.again.value !== form.controls.next.value) {
                    <div class="err">Las contraseñas no coinciden</div>
                  }
                </div>
                <div class="btns">
                  <ion-button fill="clear" type="button" (click)="cancel()">Cancelar</ion-button>
                  <ion-button type="submit" [disabled]="busy()">
                    @if (busy()) {
                      <ion-spinner name="crescent"></ion-spinner>
                    } @else {
                      Guardar
                    }
                  </ion-button>
                </div>
              </form>
            }
          </div>
        }

        <div class="section-label">Sesiones</div>
        <div class="surface">
          <p class="hint">Si perdiste un dispositivo o ves actividad que no reconoces, cierra la sesión en todos los demás. Este dispositivo seguirá con tu sesión abierta.</p>
          <ion-button expand="block" fill="outline" color="danger" (click)="signOutOthers()">
            <ion-icon slot="start" name="phone-portrait-outline"></ion-icon>
            Cerrar sesión en los demás dispositivos
          </ion-button>
        </div>

        <ion-button class="out" expand="block" fill="outline" color="medium" (click)="signOut()">
          <ion-icon slot="start" name="log-out-outline"></ion-icon>
          Cerrar sesión
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .hero {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        text-align: center;
      }
      .avatar-btn {
        position: relative;
        padding: 0;
        border: 0;
        background: none;
        border-radius: 50%;
        margin-bottom: 6px;
        cursor: pointer;
        box-shadow: var(--app-shadow);
      }
      .cam {
        position: absolute;
        right: -2px;
        bottom: -2px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-size: 17px;
        color: #fff;
        background: var(--ion-color-primary);
        border: 3px solid var(--ion-item-background, #fff);
      }
      .hint {
        margin: 0 0 12px;
        font-size: 13px;
        color: var(--ion-color-medium);
        line-height: 1.5;
      }
      .name {
        font-size: 20px;
      }
      .mail {
        color: var(--ion-color-medium);
        font-size: 14px;
        margin-bottom: 8px;
      }
      .rows {
        padding: 4px 16px;
      }
      .row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 13px 0;
        font-size: 14px;
        border-bottom: 1px solid var(--ion-border-color, rgba(128, 128, 128, 0.18));
      }
      .row:last-child {
        border-bottom: 0;
      }
      .row span {
        color: var(--ion-color-medium);
      }
      .row b {
        text-align: right;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      b.ok {
        color: var(--ion-color-success);
      }
      b.warn {
        color: var(--ion-color-warning);
      }
      .verify {
        display: flex;
        gap: 12px;
        margin-top: 14px;
      }
      .verify > ion-icon {
        font-size: 26px;
        color: var(--ion-color-warning);
        flex-shrink: 0;
      }
      .verify p {
        margin: 4px 0 8px;
        font-size: 13px;
        color: var(--ion-color-medium);
      }
      .btns {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
        flex-wrap: wrap;
      }
      .field {
        margin-bottom: 12px;
      }
      .err {
        margin-top: 4px;
        font-size: 12px;
        color: var(--ion-color-danger);
      }
      .out {
        margin-top: 22px;
      }
    `
  ]
})
export class ProfilePage implements OnInit {
  readonly auth = inject(AuthService);
  readonly cards = inject(CardsService);
  private readonly security = inject(SecurityService);
  private readonly ui = inject(UiService);
  private readonly fb = inject(FormBuilder);

  readonly open = signal(false);
  readonly busy = signal(false);
  readonly sending = signal(false);
  readonly photoBusy = signal(false);
  readonly wait = signal(0);
  readonly createdAt = signal(0);
  readonly form = this.fb.nonNullable.group({
    current: ['', Validators.required],
    next: ['', [Validators.required, strongPassword]],
    again: ['', Validators.required]
  });

  readonly initials = computed(() =>
    (this.auth.user()?.displayName || this.auth.user()?.email || '?')
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('')
  );

  readonly since = computed(() =>
    this.createdAt() ? new Date(this.createdAt()).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'
  );

  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    addIcons({ alertCircleOutline, cameraOutline, checkmarkCircle, createOutline, logOutOutline, mailOutline, phonePortraitOutline, trashOutline });
  }

  async ngOnInit(): Promise<void> {
    const profile = await this.auth.profile().catch(() => null);
    if (profile?.createdAt) this.createdAt.set(profile.createdAt);
  }

  async rename(): Promise<void> {
    const name = await this.ui.prompt('Tu nombre', 'Así aparecerá en la app.', 'text', 'Nombre completo');
    if (name === null) return;
    if (name.trim().length < 2) {
      this.ui.error('Escribe al menos 2 letras');
      return;
    }
    try {
      await this.auth.updateName(name);
      this.ui.success('Nombre actualizado');
    } catch (e) {
      this.ui.error(friendlyError(e));
    }
  }

  async pickPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.photoBusy.set(true);
    try {
      await this.auth.updatePhoto(await fileToAvatar(file));
      this.ui.success('Foto actualizada');
    } catch (e) {
      this.ui.error(friendlyError(e));
    } finally {
      this.photoBusy.set(false);
    }
  }

  async removePhoto(): Promise<void> {
    if (!(await this.ui.confirm('Quitar foto', 'Volverás a ver tus iniciales.', 'Quitar'))) return;
    try {
      await this.auth.updatePhoto('');
      this.ui.success('Foto eliminada');
    } catch (e) {
      this.ui.error(friendlyError(e));
    }
  }

  async signOutOthers(): Promise<void> {
    if (!(await this.security.confirmIdentity('Confirma tu identidad'))) return;
    if (!(await this.ui.confirm('Cerrar otras sesiones', 'Se cerrará tu sesión en todos los demás dispositivos. En este seguirás conectado.', 'Cerrar sesiones', true))) return;
    try {
      await this.ui.busy(() => this.auth.signOutOthers(), 'Cerrando sesiones…');
      this.ui.success('Sesiones cerradas en los demás dispositivos');
    } catch (e) {
      this.ui.error(friendlyError(e));
    }
  }

  async resend(): Promise<void> {
    this.sending.set(true);
    try {
      await this.auth.resendVerification();
      this.ui.success('Te enviamos el correo de verificación');
      this.wait.set(60);
      clearInterval(this.timer);
      this.timer = setInterval(() => {
        this.wait.update((n) => Math.max(0, n - 1));
        if (this.wait() === 0) clearInterval(this.timer);
      }, 1000);
    } catch (e) {
      this.ui.error(friendlyError(e));
    } finally {
      this.sending.set(false);
    }
  }

  async refresh(): Promise<void> {
    try {
      await this.auth.refreshUser();
      if (this.auth.user()?.emailVerified) this.ui.success('¡Correo verificado!');
      else this.ui.toast('Aún no aparece verificado. Abre el enlace del correo y vuelve a intentar', 'warning');
    } catch (e) {
      this.ui.error(friendlyError(e));
    }
  }

  cancel(): void {
    this.open.set(false);
    this.form.reset();
  }

  async changePassword(): Promise<void> {
    this.form.markAllAsTouched();
    const { current, next, again } = this.form.getRawValue();
    if (this.form.invalid || this.busy()) return;
    if (next !== again) return;
    if (next === current) {
      this.ui.error('La nueva contraseña debe ser distinta a la actual');
      return;
    }
    this.busy.set(true);
    try {
      await this.auth.changePassword(current, next);
      this.ui.success('Contraseña actualizada');
      this.cancel();
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'local/invalid-credential') this.ui.error('La contraseña actual no es correcta');
      else this.ui.error(friendlyError(e));
    } finally {
      this.busy.set(false);
    }
  }

  async signOut(): Promise<void> {
    if (await this.ui.confirm('Cerrar sesión', 'Tendrás que ingresar tu correo y contraseña otra vez.', 'Cerrar sesión')) await this.auth.signOut();
  }
}
