import { Component, computed, inject } from '@angular/core';
import { IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addCircleOutline,
  alertCircleOutline,
  cardOutline,
  createOutline,
  eyeOutline,
  keyOutline,
  logInOutline,
  logOutOutline,
  personAddOutline,
  phonePortraitOutline,
  pulseOutline,
  snowOutline,
  sunnyOutline,
  trashOutline,
  wifiOutline
} from 'ionicons/icons';
import { Activity, ActivityType } from '../../core/models/models';
import { ActivityService } from '../../core/services/activity.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';

const META: Record<ActivityType, { label: string; icon: string; tone: string }> = {
  login: { label: 'Inicio de sesión', icon: 'log-in-outline', tone: 'primary' },
  logout: { label: 'Cierre de sesión', icon: 'log-out-outline', tone: 'medium' },
  register: { label: 'Cuenta creada', icon: 'person-add-outline', tone: 'success' },
  card_added: { label: 'Tarjeta agregada', icon: 'add-circle-outline', tone: 'success' },
  card_updated: { label: 'Tarjeta editada', icon: 'create-outline', tone: 'primary' },
  card_deleted: { label: 'Tarjeta eliminada', icon: 'trash-outline', tone: 'danger' },
  card_frozen: { label: 'Tarjeta congelada', icon: 'snow-outline', tone: 'secondary' },
  card_unfrozen: { label: 'Tarjeta descongelada', icon: 'sunny-outline', tone: 'warning' },
  card_revealed: { label: 'Número mostrado', icon: 'eye-outline', tone: 'warning' },
  pin_set: { label: 'PIN creado', icon: 'key-outline', tone: 'success' },
  pin_changed: { label: 'PIN cambiado', icon: 'key-outline', tone: 'primary' },
  pin_removed: { label: 'PIN eliminado', icon: 'key-outline', tone: 'danger' },
  pin_failed: { label: 'Intentos de PIN fallidos', icon: 'alert-circle-outline', tone: 'danger' },
  payment: { label: 'Pago simulado', icon: 'wifi-outline', tone: 'primary' },
  password_reset: { label: 'Cambio de contraseña', icon: 'key-outline', tone: 'primary' },
  password_changed: { label: 'Contraseña cambiada', icon: 'key-outline', tone: 'primary' },
  data_exported: { label: 'Datos exportados', icon: 'create-outline', tone: 'warning' },
  sessions_closed: { label: 'Sesiones cerradas', icon: 'log-out-outline', tone: 'warning' },
  new_device: { label: 'Dispositivo nuevo', icon: 'phone-portrait-outline', tone: 'danger' }
};

@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, EmptyStateComponent],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Actividad</ion-title></ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <p class="page-sub">Todo lo que pasa en tu cuenta. Si ves algo que no reconoces, cambia tu contraseña.</p>
        @if (activity.alerts().length) {
          <div class="banner danger">
            <ion-icon name="alert-circle-outline"></ion-icon>
            <div>
              <strong>{{ activity.alerts().length }} alerta(s) de seguridad</strong>
              <p>Hubo inicios de sesión en dispositivos nuevos o intentos de PIN fallidos.</p>
            </div>
          </div>
        }
        @for (g of groups(); track g.day) {
          <div class="section-label">{{ g.day }}</div>
          <div class="surface list">
            @for (a of g.items; track a.id) {
              <div class="row activity-item" [class.alert]="a.newDevice || a.type === 'pin_failed'">
                <div class="ico" [style.color]="'var(--ion-color-' + meta(a).tone + ')'">
                  <ion-icon [name]="meta(a).icon"></ion-icon>
                </div>
                <div class="txt">
                  <strong>{{ meta(a).label }}</strong>
                  <span>{{ a.detail }}</span>
                  <small>{{ time(a) }} · {{ a.device }}</small>
                </div>
              </div>
            }
          </div>
        } @empty {
          <app-empty-state icon="pulse-outline" title="Sin actividad" text="Aquí aparecerá el historial de seguridad de tu cuenta."></app-empty-state>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .list {
        padding: 6px 14px;
      }
      .row {
        display: flex;
        gap: 12px;
        padding: 12px 0;
        border-bottom: 1px solid var(--ion-border-color);
      }
      .row:last-child {
        border-bottom: 0;
      }
      .ico {
        font-size: 24px;
        width: 36px;
        height: 36px;
        display: grid;
        place-items: center;
        border-radius: 12px;
        background: rgba(128, 128, 128, 0.12);
        flex-shrink: 0;
      }
      .txt {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .txt span {
        font-size: 13px;
        color: var(--ion-color-medium);
        word-break: break-word;
      }
      .txt small {
        font-size: 11px;
        color: var(--ion-color-medium);
        margin-top: 2px;
      }
      .alert strong {
        color: var(--ion-color-danger);
      }
    `
  ]
})
export class ActivityPage {
  readonly activity = inject(ActivityService);

  readonly groups = computed(() => {
    const map = new Map<string, Activity[]>();
    for (const a of this.activity.items().slice(0, 150)) {
      const key = this.dayLabel(a.createdAt);
      map.set(key, [...(map.get(key) ?? []), a]);
    }
    return [...map.entries()].map(([day, items]) => ({ day, items }));
  });

  constructor() {
    addIcons({ addCircleOutline, alertCircleOutline, cardOutline, createOutline, eyeOutline, keyOutline, logInOutline, logOutOutline, personAddOutline, phonePortraitOutline, pulseOutline, snowOutline, sunnyOutline, trashOutline, wifiOutline });
  }

  meta(a: Activity) {
    return META[a.type] ?? { label: a.type, icon: 'pulse-outline', tone: 'medium' };
  }

  time(a: Activity): string {
    return new Date(a.createdAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  }

  private dayLabel(ms: number): string {
    const d = new Date(ms);
    const today = new Date();
    const yesterday = new Date(Date.now() - 86400000);
    if (d.toDateString() === today.toDateString()) return 'Hoy';
    if (d.toDateString() === yesterday.toDateString()) return 'Ayer';
    return d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  }
}
