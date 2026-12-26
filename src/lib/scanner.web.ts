import { setZXingModuleOverrides } from 'barcode-detector';

/**
 * Browsers without a built-in QR reader (iPhones, for one) use the one that comes with expo-camera. It normally
 * downloads a file from a public CDN; this uses the copy scripts/build-web.mjs puts next to the web app.
 */
export function prepareScanner() {
  if (__DEV__) return; // `expo start` doesn't have the copy
  setZXingModuleOverrides({ locateFile: (file: string) => `${process.env.EXPO_BASE_URL ?? ''}/${file}` });
}
