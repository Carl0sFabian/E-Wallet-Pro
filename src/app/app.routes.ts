import { Routes } from '@angular/router';
import { authGuard, guestGuard, pinGuard } from './core/guards/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app/cards' },
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage) },
  { path: 'register', canActivate: [guestGuard], loadComponent: () => import('./features/auth/register.page').then((m) => m.RegisterPage) },
  { path: 'auth-action', loadComponent: () => import('./features/auth/auth-action.page').then((m) => m.AuthActionPage) },
  { path: 'forgot', canActivate: [guestGuard], loadComponent: () => import('./features/auth/forgot.page').then((m) => m.ForgotPage) },
  { path: 'setup-pin', canActivate: [authGuard], loadComponent: () => import('./features/onboarding/setup-pin.page').then((m) => m.SetupPinPage) },
  {
    path: 'app',
    canActivate: [authGuard, pinGuard],
    loadComponent: () => import('./features/tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      { path: 'cards', loadComponent: () => import('./features/cards/cards.page').then((m) => m.CardsPage) },
      { path: 'reminders', loadComponent: () => import('./features/reminders/reminders.page').then((m) => m.RemindersPage) },
      { path: 'activity', loadComponent: () => import('./features/activity/activity.page').then((m) => m.ActivityPage) },
      { path: 'settings', loadComponent: () => import('./features/settings/settings.page').then((m) => m.SettingsPage) },
      { path: '', pathMatch: 'full', redirectTo: 'cards' }
    ]
  },
  { path: 'card/:id', canActivate: [authGuard, pinGuard], loadComponent: () => import('./features/cards/card-detail.page').then((m) => m.CardDetailPage) },
  { path: 'card/:id/qr', canActivate: [authGuard, pinGuard], loadComponent: () => import('./features/qr/qr.page').then((m) => m.QrPage) },
  { path: 'card/:id/pay', canActivate: [authGuard, pinGuard], loadComponent: () => import('./features/pay/pay.page').then((m) => m.PayPage) },
  { path: 'scan', canActivate: [authGuard, pinGuard], loadComponent: () => import('./features/qr/scan.page').then((m) => m.ScanPage) },
  { path: 'profile', canActivate: [authGuard, pinGuard], loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage) },
  { path: 'about', canActivate: [authGuard, pinGuard], loadComponent: () => import('./features/about/about.page').then((m) => m.AboutPage) },
  { path: 'help', canActivate: [authGuard, pinGuard], loadComponent: () => import('./features/help/help.page').then((m) => m.HelpPage) },
  { path: '**', redirectTo: 'app/cards' }
];
