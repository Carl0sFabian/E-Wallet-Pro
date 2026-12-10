import { Injectable, inject } from '@angular/core';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/standalone';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

@Injectable({ providedIn: 'root' })
export class UiService {
  private readonly toastCtrl = inject(ToastController);
  private readonly loadingCtrl = inject(LoadingController);
  private readonly alertCtrl = inject(AlertController);

  async toast(message: string, color: 'success' | 'danger' | 'primary' | 'warning' = 'primary', icon = ''): Promise<void> {
    const t = await this.toastCtrl.create({
      message,
      color,
      duration: 2400,
      position: 'top',
      icon: icon || undefined,
      cssClass: 'app-toast'
    });
    await t.present();
  }

  success(message: string): Promise<void> {
    this.haptic('success');
    return this.toast(message, 'success', 'checkmark-circle-outline');
  }

  error(message: string): Promise<void> {
    this.haptic('error');
    return this.toast(message, 'danger', 'alert-circle-outline');
  }

  async busy<T>(work: () => Promise<T>, message = 'Procesando…'): Promise<T> {
    const loading = await this.loadingCtrl.create({ message, spinner: 'crescent' });
    await loading.present();
    try {
      return await work();
    } finally {
      await loading.dismiss();
    }
  }

  async confirm(header: string, message: string, confirmText = 'Confirmar', destructive = false): Promise<boolean> {
    const alert = await this.alertCtrl.create({
      header,
      message,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: confirmText, role: 'confirm', cssClass: destructive ? 'alert-danger' : '' }
      ]
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  async prompt(header: string, message: string, type: 'password' | 'text' = 'password', placeholder = ''): Promise<string | null> {
    const alert = await this.alertCtrl.create({
      header,
      message,
      inputs: [{ name: 'value', type, placeholder }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Aceptar', role: 'confirm' }
      ]
    });
    await alert.present();
    const { role, data } = await alert.onDidDismiss();
    return role === 'confirm' ? (data?.values?.value ?? '') : null;
  }

  haptic(kind: 'light' | 'success' | 'error'): void {
    const run = async () => {
      if (kind === 'light') await Haptics.impact({ style: ImpactStyle.Light });
      else await Haptics.notification({ type: kind === 'success' ? NotificationType.Success : NotificationType.Error });
    };
    run().catch(() => undefined);
  }
}
