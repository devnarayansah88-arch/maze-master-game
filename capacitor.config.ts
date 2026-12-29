import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mazemaster.game',
  appName: 'MAZE MASTER',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#14110f',
  },
};

export default config;
