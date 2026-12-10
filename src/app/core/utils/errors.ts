const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos',
  'auth/invalid-email': 'Ingresa un correo válido',
  'auth/user-disabled': 'Esta cuenta está deshabilitada',
  'auth/user-not-found': 'Correo o contraseña incorrectos',
  'auth/wrong-password': 'Correo o contraseña incorrectos',
  'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Inicia sesión o recupera tu contraseña',
  'auth/weak-password': 'La contraseña es demasiado débil',
  'auth/too-many-requests': 'Demasiados intentos. Inténtalo más tarde',
  'auth/expired-action-code': 'El enlace venció. Solicita uno nuevo desde la app',
  'auth/invalid-action-code': 'El enlace ya fue usado o no es válido. Solicita uno nuevo',
  'auth/network-request-failed': 'Sin conexión. Revisa tu internet',
  'auth/requires-recent-login': 'Vuelve a iniciar sesión para continuar',
  'auth/operation-not-allowed': 'El acceso con correo no está habilitado en Firebase',
  'auth/configuration-not-found': 'Falta habilitar Authentication en Firebase',
  'permission-denied': 'No tienes permiso para realizar esta acción',
  unavailable: 'Servicio no disponible. Inténtalo de nuevo',
  'local/email-in-use': 'Ese correo ya tiene una cuenta. Inicia sesión',
  'local/not-image': 'Elige un archivo de imagen válido',
  'local/image-too-big': 'La imagen es muy pesada. Elige una de menos de 15 MB',
  'local/invalid-credential': 'Correo o contraseña incorrectos'
};

export function friendlyError(error: unknown): string {
  const code = (error as { code?: string })?.code;
  if (code && MESSAGES[code]) return MESSAGES[code];
  console.error('[E-Wallet]', error);
  return code ? `Ocurrió un error inesperado (${code})` : 'Ocurrió un error inesperado. Inténtalo de nuevo';
}
