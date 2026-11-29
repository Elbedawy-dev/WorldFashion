import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'wf_access_token';
const REFRESH_TOKEN_KEY = 'wf_refresh_token';
const ACTIVE_MODE_KEY = 'wf_active_mode';

let memoryCache = {
  [ACCESS_TOKEN_KEY]: null,
  [REFRESH_TOKEN_KEY]: null,
  [ACTIVE_MODE_KEY]: null,
};
let hydratedAccess = false;

async function isSecureStoreReady() {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

async function setItem(key, value) {
  memoryCache[key] = value;
  if (await isSecureStoreReady()) {
    if (value == null) {
      await SecureStore.deleteItemAsync(key);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
    return;
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    if (value == null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  }
}

async function getItem(key) {
  if (memoryCache[key]) {
    return memoryCache[key];
  }

  if (await isSecureStoreReady()) {
    const stored = await SecureStore.getItemAsync(key);
    memoryCache[key] = stored || null;
    return memoryCache[key];
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    const stored = window.localStorage.getItem(key);
    memoryCache[key] = stored || null;
    return memoryCache[key];
  }

  return memoryCache[key] || null;
}

export async function getAccessToken() {
  if (hydratedAccess && memoryCache[ACCESS_TOKEN_KEY]) {
    return memoryCache[ACCESS_TOKEN_KEY];
  }
  const token = await getItem(ACCESS_TOKEN_KEY);
  hydratedAccess = true;
  return token;
}

export async function getRefreshToken() {
  return getItem(REFRESH_TOKEN_KEY);
}

export async function getTokens() {
  const [accessToken, refreshToken] = await Promise.all([
    getAccessToken(),
    getRefreshToken(),
  ]);
  return { accessToken, refreshToken };
}

export async function setTokens({ accessToken, refreshToken }) {
  hydratedAccess = true;
  await Promise.all([
    accessToken !== undefined ? setItem(ACCESS_TOKEN_KEY, accessToken) : Promise.resolve(),
    refreshToken !== undefined ? setItem(REFRESH_TOKEN_KEY, refreshToken) : Promise.resolve(),
  ]);
}

export async function clearTokens() {
  hydratedAccess = true;
  memoryCache[ACCESS_TOKEN_KEY] = null;
  memoryCache[REFRESH_TOKEN_KEY] = null;
  await Promise.all([
    setItem(ACCESS_TOKEN_KEY, null),
    setItem(REFRESH_TOKEN_KEY, null),
  ]);
}

export async function getStoredActiveMode() {
  return getItem(ACTIVE_MODE_KEY);
}

export async function setStoredActiveMode(mode) {
  return setItem(ACTIVE_MODE_KEY, mode);
}
