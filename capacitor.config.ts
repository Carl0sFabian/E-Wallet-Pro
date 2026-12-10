import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.carl0sfabian.ewallet',
  appName: 'E-Wallet',
  webDir: 'dist/e-wallet-pro/browser',
  android: { allowMixedContent: false },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_icon', iconColor: '#4338CA' }
  }
};

export default config;
