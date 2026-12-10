# E-Wallet Pro

Billetera de tarjetas segura para celular (Android/iOS) y web (PWA). Ionic 8 + Angular 18 + Capacitor 6 + Firebase.

## Funciones

- Tarjetas con diseño visual, detección de marca, validación Luhn, sin CVV guardado
- PIN obligatorio por dispositivo, huella o rostro, bloqueo automático, límite de intentos
- Confirmación de identidad para ver, editar, borrar, descongelar y pagar
- Congelar tarjeta, QR de la tarjeta (solo últimos 4), escáner QR, pago simulado
- Recordatorios con notificaciones y aviso de vencimiento de tarjetas
- Actividad de seguridad con detección de dispositivo nuevo
- Modo claro, oscuro o del sistema, ayuda con preguntas frecuentes

## Modo demo

Con `src/environments/environment.ts` vacío la app guarda todo en el dispositivo y funciona sin Firebase.

## Conectar un proyecto nuevo de Firebase

1. En https://console.firebase.google.com crea un proyecto.
2. Authentication → Método de acceso → activa Correo/contraseña.
3. Firestore Database → crear base de datos.
4. Configuración del proyecto → Tus apps → app web → copia el objeto de configuración en `src/environments/environment.ts` y `environment.prod.ts`.
5. Cambia `TU-PROYECTO-FIREBASE` en `.firebaserc` por tu ID de proyecto.
6. Publica las reglas: `npx firebase-tools login` y `npx firebase-tools deploy --only firestore:rules`.
7. Recomendado: restringe la API key por dominio y activa App Check.

## Comandos

```
npm install
npm start
npx ng build
npx cap sync android
npx cap open android
```

## Límites conocidos

Los números de tarjeta se guardan en Firestore sin cifrado propio y se protegen con reglas por usuario. Las notificaciones web solo se disparan con la app abierta.
