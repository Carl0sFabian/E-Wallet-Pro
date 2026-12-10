import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { RouteReuseStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
import { environment } from '../environments/environment';
import { Backend } from './core/backend/backend';
import { FirebaseBackend } from './core/backend/firebase.backend';
import { LocalBackend } from './core/backend/local.backend';
import { pageTransition } from './core/utils/page-transition';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideIonicAngular({ mode: 'md', innerHTMLTemplatesEnabled: false, navAnimation: pageTransition }),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: Backend, useClass: environment.firebase.apiKey ? FirebaseBackend : LocalBackend }
  ]
};
