import type { CapacitorConfig } from '@capacitor/cli';

const esProduccion = process.env['CAP_ENV'] === 'produccion';

const configuracion: CapacitorConfig = {
  appId: 'ec.edu.utmachala.petmatch',
  appName: 'PetMatch',
  webDir: 'dist/frontend/browser',
  server: {
    androidScheme: esProduccion ? 'https' : 'http',
    cleartext: !esProduccion,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#FFF5EE',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
      overlaysWebView: false,
    },
  },
};

export default configuracion;
