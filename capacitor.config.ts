import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.guardcrypt.app',
  appName: 'GuardCrypt',
  webDir: 'dist/renderer',
  server: {
    androidScheme: 'https',
  },
  android: {
    buildOptions: {
      signingType: 'apksigner',
    },
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#F5F5F7',
      showSpinner: false,
    },
  },
};

export default config;
