import { Component, computed, signal } from '@angular/core';
import { IonAccordion, IonAccordionGroup, IonBackButton, IonButtons, IonContent, IonHeader, IonItem, IonLabel, IonSearchbar, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { EmptyStateComponent } from '../../shared/empty-state.component';

const FAQ: { q: string; a: string }[] = [
  { q: '¿Guardan el código de seguridad (CVV)?', a: 'No. Nunca lo pedimos ni lo guardamos. Úsalo solo al pagar, escribiéndolo tú.' },
  { q: '¿Cómo veo el número completo de mi tarjeta?', a: 'Abre la tarjeta y toca "Mostrar número". Te pediremos tu PIN o tu huella. El número se oculta solo a los 15 segundos.' },
  { q: '¿Qué hace "Congelar"?', a: 'Bloquea el uso de esa tarjeta dentro de la app: no se puede compartir por QR ni usar en pagos hasta que la descongeles con tu PIN.' },
  { q: '¿Olvidé mi PIN, qué hago?', a: 'En la pantalla de bloqueo toca "¿Olvidaste tu PIN?". Cerraremos tu sesión en este dispositivo y, al volver a entrar con tu contraseña, crearás uno nuevo.' },
  { q: '¿Cuándo se bloquea la app?', a: 'Al abrirla de nuevo y según el tiempo que elijas en Ajustes → Bloqueo automático (al salir, 30 s, 1 min o 5 min).' },
  { q: '¿Qué pasa si me equivoco varias veces con el PIN?', a: 'Tras 5 intentos fallidos esperas unos segundos antes de reintentar, y tras 10 se cierra tu sesión. Todo queda en Actividad.' },
  { q: '¿Qué muestra el código QR?', a: 'Solo la entidad, el titular y los últimos 4 dígitos. Nunca el número completo ni el CVV.' },
  { q: '¿Cómo funcionan los recordatorios?', a: 'Crea uno con fecha y hora, y opcionalmente una tarjeta y repetición mensual o anual. Además avisamos antes de que venza cada tarjeta.' },
  { q: '¿Por qué no me llegan las notificaciones?', a: 'Activa el permiso de notificaciones en Recordatorios o en Ajustes y revisa que el dispositivo no tenga restringida la batería para la app.' },
  { q: '¿Qué es la pestaña Actividad?', a: 'Es el historial de seguridad de tu cuenta: inicios de sesión, cambios de tarjetas, PIN y avisos de dispositivos nuevos.' },
  { q: '¿El pago es real?', a: 'No. "Pagar" es una simulación para probar la experiencia; no se hace ningún cobro.' },
  { q: '¿Cómo elimino mi cuenta?', a: 'En Ajustes → Eliminar mi cuenta. Confirmas con tu contraseña y borramos tu cuenta y todos tus datos.' }
];

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonSearchbar, IonAccordionGroup, IonAccordion, IonItem, IonLabel, EmptyStateComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button defaultHref="/app/settings" text=""></ion-back-button></ion-buttons>
        <ion-title>Ayuda</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page">
        <ion-searchbar placeholder="Busca tu duda" [debounce]="120" (ionInput)="q.set(($any($event.target).value || '').toString().toLowerCase())"></ion-searchbar>
        @if (items().length) {
          <ion-accordion-group class="surface faq">
            @for (f of items(); track f.q) {
              <ion-accordion [value]="f.q">
                <ion-item slot="header"><ion-label class="ion-text-wrap"><strong>{{ f.q }}</strong></ion-label></ion-item>
                <div slot="content" class="ans">{{ f.a }}</div>
              </ion-accordion>
            }
          </ion-accordion-group>
        } @else {
          <app-empty-state icon="alert-circle-outline" title="Sin resultados" text="Prueba con otras palabras."></app-empty-state>
        }
      </div>
    </ion-content>
  `,
  styles: [
    `
      .faq {
        padding: 4px 6px;
      }
      .ans {
        padding: 0 16px 16px;
        color: var(--ion-color-medium);
      }
      ion-searchbar {
        padding: 0 0 12px;
      }
    `
  ]
})
export class HelpPage {
  readonly q = signal('');
  readonly items = computed(() => {
    const q = this.q().trim();
    return q ? FAQ.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) : FAQ;
  });
}
