import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SecurityService } from '../services/security.service';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.waitUntilReady();
  return user ? true : router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.waitUntilReady();
  return user ? router.createUrlTree(['/app/cards']) : true;
};

export const pinGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const security = inject(SecurityService);
  const router = inject(Router);
  const user = await auth.waitUntilReady();
  if (!user) return router.createUrlTree(['/login']);
  security.prepare(user.uid, auth.fresh);
  return security.hasPin() ? true : router.createUrlTree(['/setup-pin']);
};
