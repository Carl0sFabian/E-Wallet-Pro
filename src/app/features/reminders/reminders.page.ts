import { Component, computed, inject, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline, alarmOutline, checkmarkCircle, ellipseOutline, notificationsOutline, trashOutline, cardOutline } from 'ionicons/icons';
import { Reminder } from '../../core/models/models';
import { CardsService } from '../../core/services/cards.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { RemindersService } from '../../core/services/reminders.service';
import { SettingsService } from '../../core/services/settings.service';
import { UiService } from '../../core/services/ui.service';
import { daysToExpiry } from '../../core/utils/card.utils';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ReminderFormComponent } from './reminder-form.component';

@Component({
  selector: 'app-reminders',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonFab, IonFabButton, IonList, IonItem, IonLabel, IonItemSliding, IonItemOptions, IonItemOption, IonSegment, IonSegmentButton, EmptyStateComponent],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Recordatorios</ion-title></ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        @if (notifications.permission() !== 'granted') {
          <div class="banner info">
            <ion-icon name="notifications-outline"></ion-icon>
            <div>
              <strong>Activa los avisos</strong>
              <p>Te avisaremos de pagos y de tarjetas por vencer, incluso con la app cerrada.</p>
              <ion-button size="small" (click)="enable()">Activar notificaciones</ion-button>
            </div>
          </div>
        }

        <ion-segment [value]="tab()" (ionChange)="tab.set($any($event.detail.value))">
          <ion-segment-button value="pending"><ion-label>Pendientes</ion-label></ion-segment-button>
          <ion-segment-button value="done"><ion-label>Hechos</ion-label></ion-segment-button>
        </ion-segment>

        @if (tab() === 'pending') {
          @if (expiryItems().length) {
            <div class="section-label">Vencimientos de tarjetas</div>
            <ion-list class="rounded">
              @for (e of expiryItems(); track e.id) {
                <ion-item lines="full">
                  <ion-icon slot="start" name="card-outline" color="warning"></ion-icon>
                  <ion-label>
                    <h3>{{ e.alias }}</h3>
                    <p>{{ e.text }}</p>
                  </ion-label>
                </ion-item>
              }
            </ion-list>
          }
          <div class="section-label">Mis recordatorios</div>
          @if (items().length) {
            <ion-list class="rounded">
              @for (r of items(); track r.id) {
                <ion-item-sliding>
                  <ion-item lines="full" button detail="false" (click)="edit(r)">
                    <ion-button slot="start" fill="clear" (click)="toggle(r, $event)" [attr.aria-label]="r.done ? 'Marcar pendiente' : 'Marcar hecho'">
                      <ion-icon slot="icon-only" [name]="r.done ? 'checkmark-circle' : 'ellipse-outline'" [color]="r.done ? 'success' : 'medium'"></ion-icon>
                    </ion-button>
                    <ion-label>
                      <h3 [style.text-decoration]="r.done ? 'line-through' : 'none'">{{ r.title }}</h3>
                      <p [style.color]="overdue(r) ? 'var(--ion-color-danger)' : ''">{{ when(r) }}{{ cardName(r) }}{{ r.repeat !== 'none' ? ' · se repite' : '' }}</p>
                    </ion-label>
                  </ion-item>
                  <ion-item-options side="end">
                    <ion-item-option color="danger" (click)="remove(r)"><ion-icon slot="icon-only" name="trash-outline"></ion-icon></ion-item-option>
                  </ion-item-options>
                </ion-item-sliding>
              }
            </ion-list>
          } @else {
            <app-empty-state icon="alarm-outline" title="Sin recordatorios" text="Crea uno para no olvidar un pago o una fecha importante."></app-empty-state>
          }
        } @else {
          @if (items().length) {
            <ion-list class="rounded">
              @for (r of items(); track r.id) {
                <ion-item-sliding>
                  <ion-item lines="full">
                    <ion-button slot="start" fill="clear" (click)="toggle(r, $event)" aria-label="Marcar pendiente">
                      <ion-icon slot="icon-only" name="checkmark-circle" color="success"></ion-icon>
                    </ion-button>
                    <ion-label><h3 style="text-decoration: line-through">{{ r.title }}</h3><p>{{ when(r) }}</p></ion-label>
                  </ion-item>
                  <ion-item-options side="end">
                    <ion-item-option color="danger" (click)="remove(r)"><ion-icon slot="icon-only" name="trash-outline"></ion-icon></ion-item-option>
                  </ion-item-options>
                </ion-item-sliding>
              }
            </ion-list>
          } @else {
            <app-empty-state icon="alarm-outline" title="Nada completado todavía" text="Aquí verás los recordatorios que marques como hechos."></app-empty-state>
          }
        }
      </div>
      <ion-fab vertical="bottom" horizontal="end" slot="fixed">
        <ion-fab-button (click)="add()" aria-label="Nuevo recordatorio"><ion-icon name="add-outline"></ion-icon></ion-fab-button>
      </ion-fab>
    </ion-content>
  `,
  styles: [
    `
      ion-fab-button {
        --background: var(--app-gradient);
        --color: #fff;
      }
      ion-segment {
        margin-bottom: 6px;
      }
      h3 {
        font-weight: 700;
      }
    `
  ]
})
export class RemindersPage {
  readonly reminders = inject(RemindersService);
  readonly notifications = inject(NotificationsService);
  private readonly cards = inject(CardsService);
  private readonly settings = inject(SettingsService);
  private readonly ui = inject(UiService);
  private readonly modal = inject(ModalController);

  readonly tab = signal<'pending' | 'done'>('pending');
  readonly items = computed(() => (this.tab() === 'pending' ? this.reminders.pending() : this.reminders.completed()));
  readonly expiryItems = computed(() => {
    const limit = this.settings.settings().expiryReminderDays;
    return this.cards
      .cards()
      .map((c) => ({ c, d: daysToExpiry(c.expiry) }))
      .filter((x) => x.d !== null && x.d <= limit)
      .map((x) => ({ id: x.c.id, alias: x.c.alias, text: (x.d as number) < 0 ? `Venció (${x.c.expiry})` : `Vence en ${x.d} días (${x.c.expiry})` }));
  });

  constructor() {
    addIcons({ addOutline, alarmOutline, checkmarkCircle, ellipseOutline, notificationsOutline, trashOutline, cardOutline });
  }

  overdue(r: Reminder): boolean {
    return !r.done && r.dueAt < Date.now();
  }

  when(r: Reminder): string {
    const d = new Date(r.dueAt);
    const day = d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
    const hour = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    return `${this.overdue(r) ? 'Vencido · ' : ''}${day}, ${hour}`;
  }

  cardName(r: Reminder): string {
    const c = r.cardId ? this.cards.byId(r.cardId) : undefined;
    return c ? ` · ${c.alias}` : '';
  }

  async enable(): Promise<void> {
    const ok = await this.notifications.request();
    if (!ok) this.ui.error('Activa los permisos de notificaciones en los ajustes del dispositivo');
  }

  async add(): Promise<void> {
    const m = await this.modal.create({ component: ReminderFormComponent });
    await m.present();
  }

  async edit(r: Reminder): Promise<void> {
    const m = await this.modal.create({ component: ReminderFormComponent, componentProps: { reminder: r } });
    await m.present();
  }

  async toggle(r: Reminder, ev: Event): Promise<void> {
    ev.stopPropagation();
    await this.reminders.toggleDone(r);
    this.ui.haptic('light');
  }

  async remove(r: Reminder): Promise<void> {
    if (await this.ui.confirm('Eliminar recordatorio', `¿Eliminar "${r.title}"?`, 'Eliminar', true)) await this.reminders.remove(r.id);
  }
}
