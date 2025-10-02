/**
 * Configuración de autenticación para diferentes entornos
 * Permite ajustar URLs y comportamientos según el entorno
 */

interface AuthConfig {
  apiBaseUrl: string;
  webAppUrl: string;
  syncIntervalMinutes: number;
  maxStaleHours: number;
  enablePeriodicSync: boolean;
  enableDebugMode: boolean;
}

const getEnvironment = (): 'development' | 'production' | 'staging' => {
  if (typeof process !== 'undefined' && process.env.NODE_ENV) {
    return process.env.NODE_ENV as 'development' | 'production' | 'staging';
  }
  
  // Detectar entorno basado en la URL si estamos en el navegador
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'development';
    }
    if (hostname.includes('staging')) {
      return 'staging';
    }
  }
  
  return 'production';
};

const configs: Record<string, AuthConfig> = {
  development: {
    apiBaseUrl: 'https://api-staging.cursor.com',
    webAppUrl: 'https://staging.cursor.com',
    syncIntervalMinutes: 5, // Sync más frecuente en desarrollo
    maxStaleHours: 1,
    enablePeriodicSync: true,
    enableDebugMode: true,
  },
  
  staging: {
    apiBaseUrl: 'https://api-staging.cursor.com',
    webAppUrl: 'https://staging.cursor.com',
    syncIntervalMinutes: 15,
    maxStaleHours: 2,
    enablePeriodicSync: true,
    enableDebugMode: true,
  },
  
  production: {
    apiBaseUrl: 'https://api.cursor.com',
    webAppUrl: 'https://cursor.com',
    syncIntervalMinutes: 30,
    maxStaleHours: 4,
    enablePeriodicSync: true,
    enableDebugMode: false,
  },
};

export const getAuthConfig = (): AuthConfig => {
  const env = getEnvironment();
  return configs[env] || configs.production;
};

export const AUTH_ENDPOINTS = {
  VERIFY: '/auth/verify',
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  REFRESH: '/auth/refresh',
  USER_PROFILE: '/user/profile',
  SUBSCRIPTION: '/user/subscription',
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'cursor_auth_token',
  AUTH_STATE: 'cursor_auth_state',
  REFRESH_TOKEN: 'cursor_refresh_token',
  LAST_PROMPT_DISMISSED: 'cursor_last_prompt_dismissed',
} as const;

export default getAuthConfig;