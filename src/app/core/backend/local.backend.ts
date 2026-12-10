import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { AuthUser } from '../models/models';
import { Backend } from './backend';

interface LocalAccount {
  uid: string;
  email: string;
  name: string;
  salt: string;
  hash: string;
  verified: boolean;
}

const DB_KEY = 'ew:local:db';
const ACCOUNTS_KEY = 'ew:local:accounts';
const SESSION_KEY = 'ew:local:session';

const toHex = (buf: ArrayBuffer): string =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 },
    key,
    256
  );
  return toHex(bits);
}

const randomId = (): string => toHex(crypto.getRandomValues(new Uint8Array(10)).buffer);

@Injectable()
export class LocalBackend extends Backend {
  readonly mode = 'local' as const;
  private readonly user$ = new BehaviorSubject<AuthUser | null>(null);
  private readonly store$ = new BehaviorSubject<Record<string, unknown>>(this.readStore());

  constructor() {
    super();
    const uid = localStorage.getItem(SESSION_KEY);
    if (uid) {
      const acc = this.accounts().find((a) => a.uid === uid);
      if (acc) this.user$.next(this.toUser(acc));
    }
  }

  private readStore(): Record<string, unknown> {
    try {
      return JSON.parse(localStorage.getItem(DB_KEY) || '{}');
    } catch {
      return {};
    }
  }

  private writeStore(store: Record<string, unknown>): void {
    localStorage.setItem(DB_KEY, JSON.stringify(store));
    this.store$.next(store);
  }

  private accounts(): LocalAccount[] {
    try {
      return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  private toUser(a: LocalAccount): AuthUser {
    return { uid: a.uid, email: a.email, displayName: a.name, emailVerified: a.verified };
  }

  private current(): LocalAccount {
    const uid = this.user$.value?.uid;
    const acc = this.accounts().find((a) => a.uid === uid);
    if (!acc) throw { code: 'auth/requires-recent-login' };
    return acc;
  }

  authState(): Observable<AuthUser | null> {
    return this.user$.asObservable();
  }

  async signIn(email: string, password: string): Promise<AuthUser> {
    const acc = this.accounts().find((a) => a.email === email.trim().toLowerCase());
    if (!acc || (await hashPassword(password, acc.salt)) !== acc.hash) throw { code: 'local/invalid-credential' };
    localStorage.setItem(SESSION_KEY, acc.uid);
    const user = this.toUser(acc);
    this.user$.next(user);
    return user;
  }

  async signUp(name: string, email: string, password: string): Promise<AuthUser> {
    const mail = email.trim().toLowerCase();
    const list = this.accounts();
    if (list.some((a) => a.email === mail)) throw { code: 'local/email-in-use' };
    const salt = randomId();
    const acc: LocalAccount = { uid: randomId(), email: mail, name, salt, hash: await hashPassword(password, salt), verified: false };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...list, acc]));
    localStorage.setItem(SESSION_KEY, acc.uid);
    const user = this.toUser(acc);
    this.user$.next(user);
    return user;
  }

  readonly googleSupported = false;
  readonly usesPassword = true;

  async signInWithGoogle(): Promise<{ user: AuthUser; isNew: boolean }> {
    throw { code: 'local/google-unavailable' };
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
    this.user$.next(null);
  }

  async sendPasswordReset(): Promise<void> {
    return;
  }

  async applyEmailVerification(): Promise<void> {
    throw { code: 'local/unavailable' };
  }

  async checkResetCode(): Promise<string> {
    throw { code: 'local/unavailable' };
  }

  async confirmReset(): Promise<void> {
    throw { code: 'local/unavailable' };
  }

  async reloadUser(): Promise<void> {
    return;
  }

  async sendEmailVerification(): Promise<void> {
    return;
  }

  async reauthenticate(password?: string): Promise<void> {
    const acc = this.current();
    if ((await hashPassword(password ?? '', acc.salt)) !== acc.hash) throw { code: 'local/invalid-credential' };
  }

  async updatePassword(password: string): Promise<void> {
    const acc = this.current();
    const salt = randomId();
    const hash = await hashPassword(password, salt);
    const list = this.accounts().map((a) => (a.uid === acc.uid ? { ...a, salt, hash } : a));
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  }

  async updateDisplayName(name: string): Promise<void> {
    const acc = this.current();
    const list = this.accounts().map((a) => (a.uid === acc.uid ? { ...a, name } : a));
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
    this.user$.next({ ...this.user$.value!, displayName: name });
  }

  async deleteAccount(): Promise<void> {
    const acc = this.current();
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(this.accounts().filter((a) => a.uid !== acc.uid)));
    localStorage.removeItem(SESSION_KEY);
    this.user$.next(null);
  }

  watch<T>(collectionPath: string): Observable<(T & { id: string })[]> {
    const prefix = `${collectionPath}/`;
    return this.store$.pipe(
      map((store) =>
        Object.keys(store)
          .filter((k) => k.startsWith(prefix) && !k.slice(prefix.length).includes('/'))
          .map((k) => ({ ...(store[k] as T), id: k.slice(prefix.length) }))
      )
    );
  }

  watchDoc<T>(docPath: string): Observable<T | null> {
    return this.store$.pipe(map((store) => (store[docPath] === undefined ? null : (store[docPath] as T))));
  }

  async get<T>(docPath: string): Promise<T | null> {
    const value = this.readStore()[docPath];
    return value === undefined ? null : (value as T);
  }

  async set(docPath: string, data: object): Promise<void> {
    this.writeStore({ ...this.readStore(), [docPath]: data });
  }

  async add(collectionPath: string, data: object): Promise<string> {
    const id = randomId();
    this.writeStore({ ...this.readStore(), [`${collectionPath}/${id}`]: data });
    return id;
  }

  async update(docPath: string, data: object): Promise<void> {
    const store = this.readStore();
    this.writeStore({ ...store, [docPath]: { ...((store[docPath] as object) ?? {}), ...data } });
  }

  async remove(docPath: string): Promise<void> {
    const store = this.readStore();
    delete store[docPath];
    this.writeStore(store);
  }

  async removeAll(collectionPath: string): Promise<void> {
    const prefix = `${collectionPath}/`;
    const store = this.readStore();
    Object.keys(store)
      .filter((k) => k.startsWith(prefix))
      .forEach((k) => delete store[k]);
    this.writeStore(store);
  }
}
