import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  EmailAuthProvider,
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  reauthenticateWithPopup,
  signInWithPopup,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  User
} from 'firebase/auth';
import {
  Firestore,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthUser } from '../models/models';
import { Backend } from './backend';

const toAuthUser = (u: User): AuthUser => ({
  uid: u.uid,
  email: u.email ?? '',
  displayName: u.displayName ?? '',
  emailVerified: u.emailVerified
});

@Injectable()
export class FirebaseBackend extends Backend {
  readonly mode = 'firebase' as const;
  readonly googleSupported = !Capacitor.isNativePlatform();
  private readonly app: FirebaseApp = getApps()[0] ?? initializeApp(environment.firebase);
  private readonly auth: Auth = getAuth(this.app);
  private readonly db: Firestore = getFirestore(this.app);

  authState(): Observable<AuthUser | null> {
    return new Observable((sub) =>
      onAuthStateChanged(this.auth, (u) => sub.next(u ? toAuthUser(u) : null), (e) => sub.error(e))
    );
  }

  async signIn(email: string, password: string): Promise<AuthUser> {
    const res = await signInWithEmailAndPassword(this.auth, email, password);
    return toAuthUser(res.user);
  }

  async signUp(name: string, email: string, password: string): Promise<AuthUser> {
    const res = await createUserWithEmailAndPassword(this.auth, email, password);
    await updateProfile(res.user, { displayName: name });
    return toAuthUser(res.user);
  }

  get usesPassword(): boolean {
    return !!this.auth.currentUser?.providerData.some((p) => p.providerId === 'password');
  }

  async signInWithGoogle(): Promise<{ user: AuthUser; isNew: boolean }> {
    const res = await signInWithPopup(this.auth, new GoogleAuthProvider());
    return { user: toAuthUser(res.user), isNew: !!getAdditionalUserInfo(res)?.isNewUser };
  }

  signOut(): Promise<void> {
    return signOut(this.auth);
  }

  sendPasswordReset(email: string): Promise<void> {
    return sendPasswordResetEmail(this.auth, email);
  }

  async sendEmailVerification(): Promise<void> {
    if (this.auth.currentUser) await sendEmailVerification(this.auth.currentUser);
  }

  applyEmailVerification(code: string): Promise<void> {
    return applyActionCode(this.auth, code);
  }

  checkResetCode(code: string): Promise<string> {
    return verifyPasswordResetCode(this.auth, code);
  }

  confirmReset(code: string, password: string): Promise<void> {
    return confirmPasswordReset(this.auth, code, password);
  }

  async reloadUser(): Promise<void> {
    const u = this.auth.currentUser;
    if (!u) return;
    await u.reload();
    await u.getIdToken(true);
  }

  async reauthenticate(password?: string): Promise<void> {
    const u = this.auth.currentUser;
    if (!u || !u.email) throw { code: 'auth/requires-recent-login' };
    if (!this.usesPassword) {
      await reauthenticateWithPopup(u, new GoogleAuthProvider());
      return;
    }
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password ?? ''));
  }

  async updatePassword(password: string): Promise<void> {
    if (this.auth.currentUser) await updatePassword(this.auth.currentUser, password);
  }

  async updateDisplayName(name: string): Promise<void> {
    if (this.auth.currentUser) await updateProfile(this.auth.currentUser, { displayName: name });
  }

  async deleteAccount(): Promise<void> {
    if (this.auth.currentUser) await deleteUser(this.auth.currentUser);
  }

  watch<T>(collectionPath: string): Observable<(T & { id: string })[]> {
    return new Observable((sub) =>
      onSnapshot(
        collection(this.db, collectionPath),
        (snap) => sub.next(snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }))),
        (e) => sub.error(e)
      )
    );
  }

  watchDoc<T>(docPath: string): Observable<T | null> {
    return new Observable((sub) =>
      onSnapshot(
        doc(this.db, docPath),
        (snap) => sub.next(snap.exists() ? (snap.data() as T) : null),
        (e) => sub.error(e)
      )
    );
  }

  async get<T>(docPath: string): Promise<T | null> {
    const snap = await getDoc(doc(this.db, docPath));
    return snap.exists() ? (snap.data() as T) : null;
  }

  set(docPath: string, data: object): Promise<void> {
    return setDoc(doc(this.db, docPath), data);
  }

  async add(collectionPath: string, data: object): Promise<string> {
    const ref = await addDoc(collection(this.db, collectionPath), data);
    return ref.id;
  }

  update(docPath: string, data: object): Promise<void> {
    return updateDoc(doc(this.db, docPath), data as { [x: string]: any });
  }

  remove(docPath: string): Promise<void> {
    return deleteDoc(doc(this.db, docPath));
  }

  async removeAll(collectionPath: string): Promise<void> {
    const snap = await getDocs(collection(this.db, collectionPath));
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(this.db);
      snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
}
