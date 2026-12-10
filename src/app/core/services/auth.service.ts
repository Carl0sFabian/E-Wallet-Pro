import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Backend } from '../backend/backend';
import { AuthUser, Profile } from '../models/models';
import { ActivityService } from './activity.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly backend = inject(Backend);
  private readonly activity = inject(ActivityService);
  private readonly router = inject(Router);

  readonly user = signal<AuthUser | null>(null);
  readonly ready = signal(false);
  readonly isLoggedIn = computed(() => !!this.user());
  readonly mode = this.backend.mode;
  readonly googleSupported = this.backend.googleSupported;
  readonly usesPassword = () => this.backend.usesPassword;
  readonly newDeviceAlert = signal(false);
  fresh = false;

  private readyPromise?: Promise<void>;

  init(): Promise<void> {
    if (!this.readyPromise) {
      this.readyPromise = new Promise<void>((resolve) => {
        this.backend.authState().subscribe({
          next: (u) => {
            this.user.set(u);
            if (u) this.activity.start(u.uid);
            else this.activity.stop();
            this.ready.set(true);
            resolve();
          },
          error: () => {
            this.user.set(null);
            this.ready.set(true);
            resolve();
          }
        });
      });
    }
    return this.readyPromise;
  }

  async signIn(email: string, password: string): Promise<void> {
    this.fresh = true;
    let user: AuthUser;
    try {
      user = await this.backend.signIn(email.trim(), password);
    } catch (e) {
      this.fresh = false;
      throw e;
    }
    const known = await this.activity.logLogin(user.uid);
    this.newDeviceAlert.set(!known);
  }

  async signInWithGoogle(): Promise<void> {
    this.fresh = true;
    let res: { user: AuthUser; isNew: boolean };
    try {
      res = await this.backend.signInWithGoogle();
    } catch (e) {
      this.fresh = false;
      throw e;
    }
    const { user } = res;
    const existing = await this.backend.get<Profile>(`users/${user.uid}`);
    if (!existing) {
      const profile: Profile = { name: user.displayName || user.email.split('@')[0], email: user.email.toLowerCase(), createdAt: Date.now() };
      await this.backend.set(`users/${user.uid}`, profile);
      await this.activity.log('register', 'Cuenta creada con Google', user.uid);
    }
    const known = await this.activity.logLogin(user.uid);
    this.newDeviceAlert.set(!known && !!existing);
  }

  async signUp(name: string, email: string, password: string): Promise<void> {
    this.fresh = true;
    let user: AuthUser;
    try {
      user = await this.backend.signUp(name.trim(), email.trim(), password);
    } catch (e) {
      this.fresh = false;
      throw e;
    }
    const profile: Profile = { name: name.trim(), email: email.trim().toLowerCase(), createdAt: Date.now() };
    await this.backend.set(`users/${user.uid}`, profile);
    await this.activity.log('register', 'Cuenta creada', user.uid);
    try {
      await this.backend.sendEmailVerification();
    } catch {
      return;
    }
  }

  async signOut(): Promise<void> {
    await this.activity.log('logout', 'Sesión cerrada');
    this.fresh = false;
    await this.backend.signOut();
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  async forceSignOut(): Promise<void> {
    this.fresh = false;
    await this.backend.signOut();
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  async sendPasswordReset(email: string): Promise<void> {
    await this.backend.sendPasswordReset(email.trim());
  }

  applyEmailVerification(code: string): Promise<void> {
    return this.backend.applyEmailVerification(code);
  }

  checkResetCode(code: string): Promise<string> {
    return this.backend.checkResetCode(code);
  }

  confirmReset(code: string, password: string): Promise<void> {
    return this.backend.confirmReset(code, password);
  }

  async refreshUser(): Promise<void> {
    if (!this.user()) return;
    await this.backend.reloadUser();
    const fresh = await firstValueFrom(this.backend.authState());
    if (fresh) this.user.set(fresh);
  }

  resendVerification(): Promise<void> {
    return this.backend.sendEmailVerification();
  }

  reauthenticate(password?: string): Promise<void> {
    return this.backend.reauthenticate(password);
  }

  async changePassword(current: string, next: string): Promise<void> {
    await this.backend.reauthenticate(current);
    await this.backend.updatePassword(next);
    await this.activity.log('password_changed', 'Contraseña actualizada');
  }

  async updateName(name: string): Promise<void> {
    const uid = this.user()?.uid;
    if (!uid) return;
    await this.backend.updateDisplayName(name.trim());
    await this.backend.update(`users/${uid}`, { name: name.trim() });
    this.user.update((u) => (u ? { ...u, displayName: name.trim() } : u));
  }

  async deleteAccount(): Promise<void> {
    const uid = this.user()?.uid;
    if (!uid) return;
    await this.backend.removeAll(`users/${uid}/cards`);
    await this.backend.removeAll(`users/${uid}/reminders`);
    await this.backend.removeAll(`users/${uid}/activity`);
    await this.backend.remove(`users/${uid}`);
    await this.backend.deleteAccount();
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  async waitUntilReady(): Promise<AuthUser | null> {
    await this.init();
    return this.user();
  }

  profile(): Promise<Profile | null> {
    const uid = this.user()?.uid;
    return uid ? this.backend.get<Profile>(`users/${uid}`) : Promise.resolve(null);
  }

  authStateOnce(): Promise<AuthUser | null> {
    return firstValueFrom(this.backend.authState());
  }
}
