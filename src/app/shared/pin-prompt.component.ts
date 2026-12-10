import { Component, Input, ViewChild, inject, signal } from '@angular/core';
import { IonButton, IonContent, ModalController } from '@ionic/angular/standalone';
import { AuthService } from '../core/services/auth.service';
import { SecurityService } from '../core/services/security.service';
import { PinPadComponent } from './pin-pad.component';

@Component({
  selector: 'app-pin-prompt',
  standalone: true,
  imports: [IonContent, IonButton, PinPadComponent],
  template: `
    <ion-content class="ion-padding">
      <div class="wrap">
        <h2>Confirma que eres tú</h2>
        <p>{{ reason }}</p>
        <app-pin-pad #pad [message]="message()" [isError]="isError()" (completed)="submit($event)"></app-pin-pad>
        <ion-button fill="clear" (click)="cancel()">Cancelar</ion-button>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding-top: 8px;
      }
      h2 {
        margin: 8px 0 4px;
        font-weight: 800;
      }
      p {
        margin: 0 0 8px;
        color: var(--ion-color-medium);
        text-align: center;
      }
    `
  ]
})
export class PinPromptComponent {
  private readonly modal = inject(ModalController);
  private readonly security = inject(SecurityService);
  private readonly auth = inject(AuthService);

  @Input() reason = '';
  @ViewChild('pad') pad?: PinPadComponent;

  readonly message = signal('');
  readonly isError = signal(false);

  async submit(pin: string): Promise<void> {
    const result = await this.security.verifyPin(pin);
    if (result === 'ok') {
      await this.modal.dismiss(true);
      return;
    }
    this.pad?.reset(true);
    if (result === 'reset') {
      await this.modal.dismiss(false);
      await this.auth.forceSignOut();
      return;
    }
    this.isError.set(true);
    this.message.set(result === 'cooldown' ? `Espera ${this.security.cooldownSeconds()} s` : 'PIN incorrecto');
  }

  cancel(): void {
    this.modal.dismiss(false);
  }
}
