export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

export interface Profile {
  name: string;
  email: string;
  createdAt: number;
  photo?: string;
  sessionEpoch?: number;
}

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'diners' | 'discover' | 'other';

export type CardTheme = 'indigo' | 'teal' | 'sunset' | 'graphite' | 'rose' | 'forest';

export interface Card {
  id: string;
  alias: string;
  holder: string;
  issuer: string;
  brand: CardBrand;
  number: string;
  expiry: string;
  theme: CardTheme;
  favorite: boolean;
  frozen: boolean;
  createdAt: number;
}

export type CardInput = Omit<Card, 'id' | 'createdAt'>;

export type RepeatMode = 'none' | 'monthly' | 'yearly';

export interface Reminder {
  id: string;
  title: string;
  note: string;
  cardId: string;
  dueAt: number;
  repeat: RepeatMode;
  done: boolean;
  createdAt: number;
}

export type ReminderInput = Omit<Reminder, 'id' | 'createdAt'>;

export type ActivityType =
  | 'login'
  | 'logout'
  | 'register'
  | 'card_added'
  | 'card_updated'
  | 'card_deleted'
  | 'card_frozen'
  | 'card_unfrozen'
  | 'card_revealed'
  | 'pin_set'
  | 'pin_changed'
  | 'pin_removed'
  | 'pin_failed'
  | 'payment'
  | 'password_reset'
  | 'password_changed'
  | 'data_exported'
  | 'sessions_closed'
  | 'new_device';

export interface Activity {
  id: string;
  type: ActivityType;
  detail: string;
  device: string;
  deviceId: string;
  newDevice: boolean;
  createdAt: number;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  theme: ThemeMode;
  autoLockSeconds: number;
  biometrics: boolean;
  expiryReminderDays: number;
}
