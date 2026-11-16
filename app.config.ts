import { ConfigContext, ExpoConfig } from 'expo/config';

// SmartBiz Mobile (SMARTBIZ.md). Store identifiers and the server domain come
// from .env so each build can use its own; see .env.example.
// Keep the scheme in sync with APP_SCHEME in src/constants/brand.ts.
const APP_SCHEME = 'smartbizapp';
const BUNDLE_ID = process.env.EXPO_PUBLIC_IOS_BUNDLE_ID || 'com.smartbiz.mobile';
const ANDROID_PACKAGE = process.env.EXPO_PUBLIC_ANDROID_PACKAGE || 'com.smartbiz.mobile';
// Conversation links of this server open in the app (universal / app links).
const SERVER_HOST = (process.env.EXPO_PUBLIC_SMARTBIZ_SERVER_URL || '')
  .trim()
  .replace(/^https?:\/\//, '')
  .replace(/\/+$/, '');
// Test builds only: allow plain HTTP to a dev / LAN server (src/constants/brand.ts).
const ALLOW_HTTP = process.env.EXPO_PUBLIC_ALLOW_HTTP === 'true';

// SmartBiz release version: bump `version` in package.json (see CHANGELOG.smartbiz.md).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const APP_VERSION: string = require('./package.json').version;
// Build number (Android versionCode / iOS buildNumber): must grow with every
// build; the build scripts pass the commit count of the built source.
const BUILD_NUMBER = Math.max(1, parseInt(process.env.SMARTBIZ_BUILD_NUMBER ?? '', 10) || 1);

export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    name: 'SmartBiz',
    slug: process.env.EXPO_PUBLIC_APP_SLUG || 'smartbiz-mobile',
    // Based on chatwoot-mobile-app 4.11.3 (see SMARTBIZ.md).
    version: APP_VERSION,
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    scheme: APP_SCHEME,
    ios: {
      supportsTablet: true,
      bundleIdentifier: BUNDLE_ID,
      buildNumber: String(BUILD_NUMBER),
      infoPlist: {
        NSCameraUsageDescription:
          'This app requires access to the camera to upload images and videos.',
        NSPhotoLibraryUsageDescription:
          'This app requires access to the photo library to upload images.',
        NSMicrophoneUsageDescription:
          'This app requires access to the microphone for voice calls and voice notes.',
        NSAppleMusicUsageDescription:
          'This app does not use Apple Music, but a system API may require this permission.',
        UIBackgroundModes: ['fetch', 'remote-notification', 'audio', 'voip'],
        ITSAppUsesNonExemptEncryption: false,
        // Test builds only (EXPO_PUBLIC_ALLOW_HTTP=true): let the app reach a
        // server typed as http://host:port, like usesCleartextTraffic on Android.
        ...(ALLOW_HTTP
          ? {
              NSAppTransportSecurity: {
                NSAllowsArbitraryLoads: true,
                NSAllowsLocalNetworking: true,
              },
            }
          : {}),
      },
      // Please use the relative path to the google-services.json file
      googleServicesFile: process.env.EXPO_PUBLIC_IOS_GOOGLE_SERVICES_FILE,
      entitlements: { 'aps-environment': 'production' },
      associatedDomains: SERVER_HOST ? [`applinks:${SERVER_HOST}`] : [],
    },
    android: {
      adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#0870F8' },
      package: ANDROID_PACKAGE,
      versionCode: BUILD_NUMBER,
      permissions: [
        'android.permission.CAMERA',
        'android.permission.RECORD_AUDIO',
        'android.permission.POST_NOTIFICATIONS',
        'android.permission.USE_FULL_SCREEN_INTENT',
        'android.permission.FOREGROUND_SERVICE',
        'android.permission.FOREGROUND_SERVICE_MICROPHONE',
        'android.permission.MANAGE_OWN_CALLS',
      ],
      // Please use the relative path to the google-services.json file
      googleServicesFile: process.env.EXPO_PUBLIC_ANDROID_GOOGLE_SERVICES_FILE,
      intentFilters: [
        ...(SERVER_HOST
          ? [
              {
                action: 'VIEW',
                autoVerify: true,
                data: [
                  {
                    scheme: 'https',
                    host: SERVER_HOST,
                    pathPrefix: '/app/accounts/',
                    pathPattern: '/*/conversations/*',
                  },
                ],
                category: ['BROWSABLE', 'DEFAULT'],
              },
            ]
          : []),
        {
          action: 'VIEW',
          data: [
            {
              scheme: APP_SCHEME,
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    extra: {
      eas: {
        projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
        storybookEnabled: process.env.EXPO_STORYBOOK_ENABLED,
      },
    },
    owner: process.env.EXPO_OWNER || undefined,
    plugins: [
      'expo-font',
      'expo-image',
      'expo-status-bar',
      [
        'expo-splash-screen',
        {
          // Square launch icon (logo tile + word mark), 200 dp wide; see make_icons.py.
          image: './assets/splash-icon.png',
          imageWidth: 200,
          resizeMode: 'contain',
          backgroundColor: '#ffffff',
        },
      ],
      [
        'react-native-permissions',
        {
          iosPermissions: ['Camera', 'PhotoLibrary', 'MediaLibrary', 'Notifications', 'Microphone'],
        },
      ],
      [
        '@sentry/react-native',
        {
          url: 'https://sentry.io/',
          project: process.env.EXPO_PUBLIC_SENTRY_PROJECT_NAME,
          organization: process.env.EXPO_PUBLIC_SENTRY_ORG_NAME,
        },
      ],
      'expo-web-browser',
      '@config-plugins/react-native-webrtc',
      '@react-native-community/datetimepicker',
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      [
        'expo-build-properties',
        {
          // compileSdk/targetSdk 36 = Expo SDK 54 / RN 0.81 default (Android 16).
          // notifee (issue #808) needs compileSdk >= 35, satisfied by 36.
          android: {
            minSdkVersion: 24,
            compileSdkVersion: 36,
            targetSdkVersion: 36,
            enableProguardInReleaseBuilds: true,
            usesCleartextTraffic: ALLOW_HTTP,
          },
        },
      ],
      './with-ffmpeg-pod.js',
      './with-android-notification-channel.js',
      './with-notifee-maven-repo.js',
      './with-ios-modular-headers.js',
      './with-ios-scene-lifecycle.js',
    ],
  };
};
