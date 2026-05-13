import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Cuánto Cuesta Lima',
  slug: 'cuanto-cuesta-lima',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'cuantocuesta',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0F172A',
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'pe.cuantocuesta.app',
    infoPlist: {
      NSCameraUsageDescription:
        'Cuánto Cuesta usa la cámara para tomar foto del precio que estás reportando.',
      NSLocationWhenInUseUsageDescription:
        'Usamos tu ubicación para registrar dónde se vio el precio y mostrar precios cerca de ti.',
      NSPhotoLibraryUsageDescription:
        'Permite elegir una foto de la galería para tu reporte de precio.',
      ITSAppUsesNonExemptEncryption: false,
    },
    config: {
      googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY,
    },
  },
  android: {
    package: 'pe.cuantocuesta.app',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0F172A',
    },
    permissions: [
      'CAMERA',
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'READ_MEDIA_IMAGES',
      'INTERNET',
    ],
    config: {
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY,
      },
    },
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-camera',
      {
        cameraPermission:
          'Cuánto Cuesta necesita la cámara para tomar foto del precio que reportas.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Permite elegir una foto de la galería para tu reporte de precio.',
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'Usamos tu ubicación para registrar dónde se vio el precio.',
      },
    ],
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-0000~0000',
        iosAppId: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID ?? 'ca-app-pub-0000~0000',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    eas: {
      projectId: process.env.EAS_PROJECT_ID,
    },
  },
};

export default config;
