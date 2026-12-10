import { Component } from '@angular/core';
import { IonAccordion, IonAccordionGroup, IonBackButton, IonButtons, IonContent, IonHeader, IonItem, IonLabel, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { LogoComponent } from '../../shared/logo.component';

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'Privacidad',
    body: [
      'Guardamos solo lo necesario para que la app funcione: tu correo, tu nombre, tus tarjetas, tus recordatorios y el historial de seguridad de tu cuenta.',
      'Nunca pedimos ni guardamos el código de seguridad (CVV).',
      'Tu PIN no sale de tu dispositivo: se guarda aquí solo como una huella irreversible y no se envía a ningún servidor.',
      'Tus datos son tuyos: solo tu cuenta puede leerlos y puedes exportarlos o eliminarlos cuando quieras desde Ajustes.'
    ]
  },
  {
    title: 'Términos de uso',
    body: [
      'E-Wallet es una billetera para organizar y consultar tus tarjetas. No procesa pagos reales: la función "Pagar" es una simulación.',
      'Eres responsable de mantener en secreto tu contraseña y tu PIN y de cerrar sesión en dispositivos que no sean tuyos.',
      'Si ves actividad que no reconoces en la pestaña Actividad, cambia tu contraseña de inmediato.'
    ]
  },
  {
    title: 'Seguridad',
    body: [
      'Protegemos la app con PIN obligatorio por dispositivo, huella o rostro opcional, bloqueo automático y confirmación de identidad antes de mostrar un número completo.',
      'Detectamos inicios de sesión desde dispositivos nuevos y te lo mostramos en Actividad.'
    ]
  },
  {
    title: 'Tus datos',
    body: [
      'Puedes descargar una copia de tu información desde Ajustes → Exportar mis datos. Los números de tarjeta salen enmascarados.',
      'Al eliminar tu cuenta se borran tu perfil, tarjetas, recordatorios y actividad de forma definitiva.'
    ]
  }
];

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonAccordionGroup, IonAccordion, IonItem, IonLabel, LogoComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/app/settings" text=""></ion-back-button></ion-buttons>
        <ion-title>Acerca de</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <div class="brand">
          <app-logo [size]="72" tagline="Tus tarjetas, seguras y a un toque"></app-logo>
          <small>Versión {{ version }}</small>
        </div>
        <ion-accordion-group class="surface acc" [value]="'Privacidad'">
          @for (s of sections; track s.title) {
            <ion-accordion [value]="s.title">
              <ion-item slot="header"><ion-label><strong>{{ s.title }}</strong></ion-label></ion-item>
              <div slot="content" class="body">
                @for (p of s.body; track p) {
                  <p>{{ p }}</p>
                }
              </div>
            </ion-accordion>
          }
        </ion-accordion-group>
        <p class="foot">© 2026 E-Wallet</p>
      </div>
    </ion-content>
  `,
  styles: [
    `
      .brand {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 12px 0 20px;
      }
      small {
        color: var(--ion-color-medium);
      }
      .acc {
        padding: 4px 6px;
      }
      .body {
        padding: 0 16px 8px;
      }
      .body p {
        margin: 0 0 10px;
        color: var(--ion-color-medium);
        line-height: 1.5;
      }
      .foot {
        text-align: center;
        font-size: 12px;
        color: var(--ion-color-medium);
        margin-top: 16px;
      }
    `
  ]
})
export class AboutPage {
  readonly sections = SECTIONS;
  readonly version = '1.0.0';
}
