import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.pencilt.app',
  appName: 'Pencilt',
  webDir: '../web/build',
  backgroundColor: '#fefcf8',
  plugins: {
    SplashScreen: { launchAutoHide: true, launchShowDuration: 0, backgroundColor: '#fefcf8' },
    Keyboard: { resize: 'native' },
    StatusBar: { style: 'DEFAULT', overlaysWebView: true }
  }
}

export default config
