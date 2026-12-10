import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  chevronForwardOutline,
  downloadOutline,
  informationCircleOutline,
  mailOutline,
  helpCircleOutline,
  keyOutline,
  lockClosedOutline,
  logOutOutline,
  notificationsOutline,
  personOutline,
  shieldCheckmarkOutline,
  timerOutline,
  trashOutline,
  fingerPrintOutline
} from 'ionicons/icons';
import { ActivityService } from '../../core/services/activity.service';
import { AuthService } from '../../core/services/auth.service';
import { CardsService } from '../../core/services/cards.service';
import { RemindersService } from '../../core/services/reminders.service';
import { maskCard } from '../../core/utils/card.utils';
import { NotificationsService } from '../../core/services/notifications.service';
import { SecurityService } from '../../core/services/security.service';
import { SettingsService } from '../../core/services/settings.service';
import { UiService } from '../../core/services/ui.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { friendlyError } from '../../core/utils/errors';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonIcon, IonToggle, IonSelect, IonSelectOption, IonSegment, IonSegmentButton, AvatarComponent],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Ajustes</ion-title></ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="surface profile" (click)="go('/profile')" role="button" tabindex="0">
          <app-avatar [photo]="auth.photo()" [initials]="initials()" [size]="56"></app-avatar>
          <div class="who">
            <strong>{{ auth.user()?.displayName || 'Sin nombre' }}</strong>
            <span>{{ auth.user()?.email }}</span>
            <small [class.ok]="auth.user()?.emailVerified">{{ auth.user()?.emailVerified ? 'Correo verificado' : 'Correo sin verificar' }}</small>
          </div>
          <ion-icon name="chevron-forward-outline"></ion-icon>
        </div>

        <div class="section-label">Cuenta</div>
        <ion-list class="rounded">
          <ion-item button detail="false" (click)="go('/profile')">
            <ion-icon slot="start" name="person-outline"></ion-icon>
            <ion-label>Mi perfil</ion-label>
          </ion-item>
          @if (auth.usesPassword()) {
            <ion-item button detail="false" (click)="go('/profile')">
              <ion-icon slot="start" name="key-outline"></ion-icon>
              <ion-label>Cambiar contraseña</ion-label>
            </ion-item>
          }
          @if (!auth.user()?.emailVerified) {
            <ion-item button detail="false" (click)="go('/profile')">
              <ion-icon slot="start" name="mail-outline"></ion-icon>
              <ion-label>
                Verificar mi correo
                <p>Aún no está verificado</p>
              </ion-label>
            </ion-item>
          }
          <ion-item button detail="false" (click)="exportData()">
            <ion-icon slot="start" name="download-outline"></ion-icon>
            <ion-label>
              Exportar mis datos
              <p>Copia de tus tarjetas (enmascaradas) y recordatorios</p>
            </ion-label>
          </ion-item>
        </ion-list>

        <div class="section-label">Seguridad</div>
        <ion-list class="rounded">
          <ion-item button detail="false" (click)="changePin()">
            <ion-icon slot="start" name="key-outline"></ion-icon>
            <ion-label>Cambiar PIN</ion-label>
          </ion-item>
          @if (security.biometricAvailable()) {
            <ion-item>
              <ion-icon slot="start" name="finger-print-outline"></ion-icon>
              <ion-label>Huella o rostro</ion-label>
              <ion-toggle [checked]="settings.settings().biometrics" (ionChange)="toggleBio($event.detail.checked)"></ion-toggle>
            </ion-item>
          }
          <ion-item>
            <ion-icon slot="start" name="timer-outline"></ion-icon>
            <ion-select label="Bloqueo automático" [value]="settings.settings().autoLockSeconds" (ionChange)="settings.patch({ autoLockSeconds: $event.detail.value })" interface="popover">
              <ion-select-option [value]="0">Al salir de la app</ion-select-option>
              <ion-select-option [value]="30">A los 30 segundos</ion-select-option>
              <ion-select-option [value]="60">Al minuto</ion-select-option>
              <ion-select-option [value]="300">A los 5 minutos</ion-select-option>
            </ion-select>
          </ion-item>
          <ion-item button detail="false" (click)="security.lock()">
            <ion-icon slot="start" name="lock-closed-outline"></ion-icon>
            <ion-label>Bloquear ahora</ion-label>
          </ion-item>
        </ion-list>

        <div class="section-label">Avisos</div>
        <ion-list class="rounded">
          <ion-item>
            <ion-icon slot="start" name="notifications-outline"></ion-icon>
            <ion-label>
              Notificaciones
              <p>{{ notifications.permission() === 'granted' ? 'Activadas' : 'Desactivadas' }}</p>
            </ion-label>
            <ion-toggle [checked]="notifications.permission() === 'granted'" (ionChange)="toggleNotifications($event.detail.checked)"></ion-toggle>
          </ion-item>
          <ion-item>
            <ion-icon slot="start" name="shield-checkmark-outline"></ion-icon>
            <ion-select label="Avisar vencimiento con" [value]="settings.settings().expiryReminderDays" (ionChange)="settings.patch({ expiryReminderDays: $event.detail.value })" interface="popover">
              <ion-select-option [value]="15">15 días</ion-select-option>
              <ion-select-option [value]="30">30 días</ion-select-option>
              <ion-select-option [value]="60">60 días</ion-select-option>
            </ion-select>
          </ion-item>
        </ion-list>

        <div class="section-label">Apariencia</div>
        <div class="surface">
          <ion-segment [value]="settings.settings().theme" (ionChange)="settings.patch({ theme: $any($event.detail.value) })">
            <ion-segment-button value="system"><ion-label>Sistema</ion-label></ion-segment-button>
            <ion-segment-button value="light"><ion-label>Claro</ion-label></ion-segment-button>
            <ion-segment-button value="dark"><ion-label>Oscuro</ion-label></ion-segment-button>
          </ion-segment>
        </div>

        <div class="section-label">Más</div>
        <ion-list class="rounded">
          <ion-item button detail="false" (click)="go('/help')">
            <ion-icon slot="start" name="help-circle-outline"></ion-icon>
            <ion-label>Ayuda y preguntas frecuentes</ion-label>
          </ion-item>
          <ion-item button detail="false" (click)="go('/about')">
            <ion-icon slot="start" name="information-circle-outline"></ion-icon>
            <ion-label>Acerca de, privacidad y términos</ion-label>
          </ion-item>
          <ion-item button detail="false" (click)="signOut()">
            <ion-icon slot="start" name="log-out-outline"></ion-icon>
            <ion-label>Cerrar sesión</ion-label>
          </ion-item>
          <ion-item button detail="false" (click)="deleteAccount()">
            <ion-icon slot="start" name="trash-outline" color="danger"></ion-icon>
            <ion-label color="danger">Eliminar mi cuenta</ion-label>
          </ion-item>
        </ion-list>
        <p class="foot">E-Wallet 1.0.0 · {{ auth.mode === 'firebase' ? 'Sincronizado con la nube' : 'Modo demo (solo en este dispositivo)' }}</p>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .profile {
        display: flex;
        align-items: center;
        gap: 14px;
        cursor: pointer;
      }
      .avatar {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        font-weight: 800;
        font-size: 20px;
        color: #fff;
        background: var(--app-gradient);
        flex-shrink: 0;
      }
      .who {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
      }
      .who span {
        color: var(--ion-color-medium);
        font-size: 13px;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .who small {
        color: var(--ion-color-warning);
        font-weight: 600;
      }
      .who small.ok {
        color: var(--ion-color-success);
      }
      ion-item ion-icon[slot='start'] {
        color: var(--ion-color-primary);
      }
      ion-item ion-icon[color='danger'] {
        color: var(--ion-color-danger);
      }
      .foot {
        text-align: center;
        font-size: 12px;
        color: var(--ion-color-medium);
        margin-top: 8px;
      }
    `
  ]
})
export class SettingsPage {
  readonly auth = inject(AuthService);
  readonly security = inject(SecurityService);
  readonly settings = inject(SettingsService);
  readonly notifications = inject(NotificationsService);
  private readonly cards = inject(CardsService);
  private readonly reminders = inject(RemindersService);
  private readonly activity = inject(ActivityService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);

  readonly initials = computed(() =>
    (this.auth.user()?.displayName || this.auth.user()?.email || '?')
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('')
  );

  constructor() {
    addIcons({ chevronForwardOutline, downloadOutline, informationCircleOutline, mailOutline, helpCircleOutline, keyOutline, lockClosedOutline, logOutOutline, notificationsOutline, personOutline, shieldCheckmarkOutline, timerOutline, trashOutline, fingerPrintOutline });
  }

  go(url: string): void {
    this.router.navigateByUrl(url);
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

  async changePin(): Promise<void> {
    if (await this.security.confirmIdentity('Confirma tu PIN actual')) this.router.navigate(['/setup-pin'], { queryParams: { change: 1 } });
  }

  async toggleBio(on: boolean): Promise<void> {
    if (on && !(await this.security.tryBiometricForce('Activa el desbloqueo biométrico'))) {
      this.settings.patch({ biometrics: false });
      this.ui.error('No se pudo verificar tu huella o rostro');
      return;
    }
    this.settings.patch({ biometrics: on });
  }

  async toggleNotifications(on: boolean): Promise<void> {
    if (on) {
      if (!(await this.notifications.request())) this.ui.error('Activa los permisos en los ajustes del dispositivo');
    } else {
      this.ui.toast('Para desactivarlas, hazlo en los ajustes del dispositivo', 'primary');
      await this.notifications.refreshPermission();
    }
  }

  async exportData(): Promise<void> {
    if (!(await this.security.confirmIdentity('Confirma tu identidad para exportar'))) return;
    const data = {
      exportadoEl: new Date().toISOString(),
      cuenta: { nombre: this.auth.user()?.displayName ?? '', correo: this.auth.user()?.email ?? '' },
      tarjetas: this.cards.cards().map((c) => ({
        alias: c.alias,
        titular: c.holder,
        entidad: c.issuer,
        marca: c.brand,
        numero: maskCard(c.number),
        vencimiento: c.expiry,
        favorita: c.favorite,
        congelada: c.frozen
      })),
      recordatorios: this.reminders.reminders().map((r) => ({
        titulo: r.title,
        nota: r.note,
        fecha: new Date(r.dueAt).toISOString(),
        repetir: r.repeat,
        hecho: r.done
      }))
    };
    const text = JSON.stringify(data, null, 2);
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({ title: 'Mis datos de E-Wallet', text, dialogTitle: 'Exportar mis datos' });
      } else {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'e-wallet-mis-datos.json';
        a.click();
        URL.revokeObjectURL(url);
      }
      await this.activity.log('data_exported', 'Exportó una copia de sus datos');
      this.ui.success('Datos exportados');
    } catch (e) {
      if ((e as { message?: string })?.message?.toLowerCase().includes('cancel')) return;
      this.ui.error(friendlyError(e));
    }
  }

  async signOut(): Promise<void> {
    if (await this.ui.confirm('Cerrar sesión', 'Tendrás que ingresar tu correo y contraseña otra vez.', 'Cerrar sesión')) await this.auth.signOut();
  }

  async deleteAccount(): Promise<void> {
    const ok = await this.ui.confirm('Eliminar cuenta', 'Se borrarán tu cuenta, tarjetas, recordatorios y actividad. No se puede deshacer.', 'Continuar', true);
    if (!ok) return;
    const uid = this.auth.user()?.uid;
    let password: string | null | undefined;
    if (this.auth.usesPassword()) {
      password = await this.ui.prompt('Confirma tu contraseña', 'Por seguridad, escríbela para eliminar tu cuenta.');
      if (!password) return;
    }
    try {
      await this.ui.busy(async () => {
        await this.auth.reauthenticate(password ?? undefined);
        await this.auth.deleteAccount();
      }, 'Eliminando…');
      if (uid) this.security.forgetPin(uid);
      this.ui.success('Cuenta eliminada');
    } catch (e) {
      this.ui.error(friendlyError(e));
    }
  }
}
