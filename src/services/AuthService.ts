/**
 * AuthService - Maneja la autenticación y verificación del estado PRO
 * Soluciona el problema de sincronización entre cursor.com y la aplicación de escritorio
 */

import { getAuthConfig, AUTH_ENDPOINTS, STORAGE_KEYS } from '../config/auth.config';

interface UserSubscription {
  isPro: boolean;
  subscriptionType: 'free' | 'pro' | 'team';
  expiresAt?: string;
  lastSyncedAt: string;
}

interface AuthResponse {
  user: {
    id: string;
    email: string;
    subscription: UserSubscription;
  };
  token: string;
}

class AuthService {
  private static instance: AuthService;
  private config = getAuthConfig();
  private syncInterval: NodeJS.Timeout | null = null;
  
  private constructor() {
    this.startPeriodicSync();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Verifica el estado de autenticación con el servidor
   * Esto soluciona el problema de que la app de escritorio no refleje el estado PRO actualizado
   */
  public async verifyAuthStatus(): Promise<UserSubscription | null> {
    try {
      const token = this.getStoredToken();
      if (!token) {
        console.log('No auth token found');
        return null;
      }

      const response = await fetch(`${this.config.apiBaseUrl}${AUTH_ENDPOINTS.VERIFY}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Token expirado, limpiar estado local
          this.clearAuthState();
          return null;
        }
        throw new Error(`Auth verification failed: ${response.status}`);
      }

      const authData: AuthResponse = await response.json();
      const subscription = {
        ...authData.user.subscription,
        lastSyncedAt: new Date().toISOString(),
      };

      // Actualizar estado local con datos del servidor
      this.updateLocalAuthState(subscription);
      
      console.log('Auth status verified:', subscription);
      return subscription;
    } catch (error) {
      console.error('Error verifying auth status:', error);
      // En caso de error de red, usar estado local si existe y es reciente
      return this.getLocalAuthState();
    }
  }

  /**
   * Obtiene el estado de autenticación local
   * Incluye verificación de caducidad para evitar usar datos obsoletos
   */
  public getLocalAuthState(): UserSubscription | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.AUTH_STATE);
      if (!stored) return null;

      const authState = JSON.parse(stored);
      const lastSynced = new Date(authState.lastSyncedAt);
      const now = new Date();
      const hoursSinceSync = (now.getTime() - lastSynced.getTime()) / (1000 * 60 * 60);

      // Usar configuración para determinar cuándo el estado es obsoleto
      if (hoursSinceSync > this.config.maxStaleHours) {
        console.log('Local auth state is stale, triggering refresh');
        this.verifyAuthStatus(); // Async refresh
        return authState; // Pero devolver el estado actual mientras tanto
      }

      return authState;
    } catch (error) {
      console.error('Error reading local auth state:', error);
      return null;
    }
  }

  /**
   * Actualiza el estado de autenticación local
   */
  private updateLocalAuthState(subscription: UserSubscription): void {
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH_STATE, JSON.stringify(subscription));
      
      // Emitir evento para que otros componentes se actualicen
      window.dispatchEvent(new CustomEvent('auth-state-updated', {
        detail: subscription
      }));
    } catch (error) {
      console.error('Error updating local auth state:', error);
    }
  }

  /**
   * Limpia el estado de autenticación
   */
  public clearAuthState(): void {
    localStorage.removeItem(STORAGE_KEYS.AUTH_STATE);
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    
    window.dispatchEvent(new CustomEvent('auth-state-cleared'));
  }

  /**
   * Obtiene el token almacenado
   */
  private getStoredToken(): string | null {
    return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  }

  /**
   * Inicia sincronización periódica del estado de autenticación
   * Esto asegura que el estado PRO se mantenga actualizado
   */
  private startPeriodicSync(): void {
    if (!this.config.enablePeriodicSync) return;
    
    // Usar configuración para el intervalo de sincronización
    const intervalMs = this.config.syncIntervalMinutes * 60 * 1000;
    this.syncInterval = setInterval(() => {
      this.verifyAuthStatus();
    }, intervalMs);
    
    if (this.config.enableDebugMode) {
      console.log(`Auth sync started: every ${this.config.syncIntervalMinutes} minutes`);
    }
  }

  /**
   * Detiene la sincronización periódica
   */
  public stopPeriodicSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Fuerza una sincronización inmediata
   * Útil cuando el usuario reporta que su estado PRO no se refleja
   */
  public async forceSyncAuthState(): Promise<UserSubscription | null> {
    console.log('Forcing auth state synchronization...');
    return await this.verifyAuthStatus();
  }

  /**
   * Verifica si el usuario tiene suscripción PRO activa
   */
  public async isProUser(): Promise<boolean> {
    const authState = await this.verifyAuthStatus();
    return authState?.isPro === true;
  }
}

export default AuthService;
export type { UserSubscription, AuthResponse };