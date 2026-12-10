import { Component, effect, inject, untracked } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';
import { AuthService } from './core/services/auth.service';
import { CardsService } from './core/services/cards.service';
import { NotificationsService } from './core/services/notifications.service';
import { RemindersService } from './core/services/reminders.service';
import { SecurityService } from './core/services/security.service';
import { SettingsService } from './core/services/settings.service';
import { LockScreenComponent } from './shared/lock-screen.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonRouterOutlet, LockScreenComponent],
  template: `
    <ion-app>
      <ion-router-outlet></ion-router-outlet>
      @if (security.locked() && auth.user()) {
        <app-lock-screen></app-lock-screen>
      }
    </ion-app>
  `
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly security = inject(SecurityService);
  private readonly cards = inject(CardsService);
  private readonly reminders = inject(RemindersService);
  private readonly settings = inject(SettingsService);
  private readonly notifications = inject(NotificationsService);

  constructor() {
    this.auth.init();
    this.notifications.refreshPermission();
    effect(() => {
      const user = this.auth.user();
      untracked(() => {
        if (user) {
          this.cards.start(user.uid);
          this.reminders.start(user.uid);
          this.security.start(user.uid, this.auth.fresh);
        } else {
          this.cards.stop();
          this.reminders.stop();
          this.security.stop();
        }
      });
    });
    if (Capacitor.isNativePlatform()) StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
  }
}
