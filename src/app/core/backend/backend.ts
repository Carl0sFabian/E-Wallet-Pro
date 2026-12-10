import { Observable } from 'rxjs';
import { AuthUser } from '../models/models';

export abstract class Backend {
  abstract readonly mode: 'firebase' | 'local';
  abstract authState(): Observable<AuthUser | null>;
  abstract signIn(email: string, password: string): Promise<AuthUser>;
  abstract signUp(name: string, email: string, password: string): Promise<AuthUser>;
  abstract readonly googleSupported: boolean;
  abstract readonly usesPassword: boolean;
  abstract signInWithGoogle(): Promise<{ user: AuthUser; isNew: boolean }>;
  abstract signOut(): Promise<void>;
  abstract sendPasswordReset(email: string): Promise<void>;
  abstract sendEmailVerification(): Promise<void>;
  abstract applyEmailVerification(code: string): Promise<void>;
  abstract checkResetCode(code: string): Promise<string>;
  abstract confirmReset(code: string, password: string): Promise<void>;
  abstract reloadUser(): Promise<void>;
  abstract reauthenticate(password?: string): Promise<void>;
  abstract updatePassword(password: string): Promise<void>;
  abstract updateDisplayName(name: string): Promise<void>;
  abstract deleteAccount(): Promise<void>;

  abstract watch<T>(collectionPath: string): Observable<(T & { id: string })[]>;
  abstract watchDoc<T>(docPath: string): Observable<T | null>;
  abstract get<T>(docPath: string): Promise<T | null>;
  abstract set(docPath: string, data: object): Promise<void>;
  abstract add(collectionPath: string, data: object): Promise<string>;
  abstract update(docPath: string, data: object): Promise<void>;
  abstract remove(docPath: string): Promise<void>;
  abstract removeAll(collectionPath: string): Promise<void>;
}
