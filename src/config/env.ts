import { Platform } from 'react-native';

const BACKEND_PORT = 4000;

/**
 * How the APK finds your backend in development (__DEV__).
 *
 * - `lan`        → real phone on same Wi‑Fi (set DEV_LAN_HOST to your PC IP from ipconfig)
 * - `emulator`   → Android emulator (uses 10.0.2.2)
 * - `usb`        → phone USB + `adb reverse tcp:4000 tcp:4000` (uses localhost)
 * - `production` → live API (no local backend needed)
 * - `auto`       → emulator if detected, else LAN
 */
export type DevApiMode =
  | 'auto'
  | 'lan'
  | 'emulator'
  | 'usb'
  | 'production';

/** Live API — used when mode is `production` (or release builds). */
export const LIVE_API_BASE = 'https://crm.intefai.com/api';

/** ← `production` = live server | `lan` = local PC Wi‑Fi backend */
export const DEV_API_MODE: DevApiMode = 'production';
/**
 * Your PC Wi‑Fi IPv4 — only for `lan` mode (run `ipconfig` on Windows).
 */
export const DEV_LAN_HOST = '192.168.29.97';

type AndroidPlatformConstants = {
  Brand?: string;
  Model?: string;
  Manufacturer?: string;
};

function isAndroidEmulator(): boolean {
  if (Platform.OS !== 'android') return false;
  const c = Platform.constants as AndroidPlatformConstants;
  const model = (c.Model ?? '').toLowerCase();
  const brand = (c.Brand ?? '').toLowerCase();
  const mfr = (c.Manufacturer ?? '').toLowerCase();
  return (
    model.includes('sdk_gphone') ||
    model.includes('emulator') ||
    model.includes('android sdk built for') ||
    (brand === 'google' && mfr === 'google' && model.includes('sdk'))
  );
}

function resolveDevHost(): string {
  switch (DEV_API_MODE) {
    case 'production':
      return '';
    case 'emulator':
      return '10.0.2.2';
    case 'usb':
      return 'localhost';
    case 'lan':
      return DEV_LAN_HOST;
    case 'auto':
    default:
      if (Platform.OS === 'android' && isAndroidEmulator()) {
        return '10.0.2.2';
      }
      if (Platform.OS === 'ios') {
        return 'localhost';
      }
      return DEV_LAN_HOST;
  }
}

export const API_BASE_URL = (() => {
  if (!__DEV__ || DEV_API_MODE === 'production') {
    return LIVE_API_BASE;
  }
  const host = resolveDevHost();
  return `http://${host}:${BACKEND_PORT}/api`;
})();
