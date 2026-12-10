import { Component, Input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cardOutline, alarmOutline, pulseOutline, alertCircleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [IonIcon],
  template: `
    <div class="empty">
      <div class="badge"><ion-icon [name]="icon"></ion-icon></div>
      <h3>{{ title }}</h3>
      <p>{{ text }}</p>
      <ng-content></ng-content>
    </div>
  `,
  styles: [
    `
      .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 56px 24px;
      }
      .badge {
        width: 84px;
        height: 84px;
        border-radius: 28px;
        display: grid;
        place-items: center;
        background: rgba(var(--ion-color-primary-rgb), 0.12);
        color: var(--ion-color-primary);
        font-size: 40px;
      }
      h3 {
        margin: 18px 0 6px;
        font-weight: 800;
      }
      p {
        margin: 0 0 18px;
        color: var(--ion-color-medium);
        max-width: 280px;
      }
    `
  ]
})
export class EmptyStateComponent {
  @Input() icon = 'card-outline';
  @Input() title = '';
  @Input() text = '';

  constructor() {
    addIcons({ cardOutline, alarmOutline, pulseOutline, alertCircleOutline });
  }
}
