import { Component, inject } from '@angular/core';
import { IonBadge, IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { alarmOutline, cardOutline, pulseOutline, settingsOutline } from 'ionicons/icons';
import { ActivityService } from '../../core/services/activity.service';
import { RemindersService } from '../../core/services/reminders.service';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="cards">
          <ion-icon name="card-outline"></ion-icon>
          <ion-label>Tarjetas</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="reminders">
          <ion-icon name="alarm-outline"></ion-icon>
          <ion-label>Recordatorios</ion-label>
          @if (reminders.dueCount() > 0) {
            <ion-badge color="danger">{{ reminders.dueCount() }}</ion-badge>
          }
        </ion-tab-button>
        <ion-tab-button tab="activity">
          <ion-icon name="pulse-outline"></ion-icon>
          <ion-label>Actividad</ion-label>
          @if (activity.alerts().length > 0) {
            <ion-badge color="warning">!</ion-badge>
          }
        </ion-tab-button>
        <ion-tab-button tab="settings">
          <ion-icon name="settings-outline"></ion-icon>
          <ion-label>Ajustes</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `
})
export class TabsPage {
  readonly reminders = inject(RemindersService);
  readonly activity = inject(ActivityService);

  constructor() {
    addIcons({ cardOutline, alarmOutline, pulseOutline, settingsOutline });
  }
}
