/**
 * useAuth - Hook personalizado para manejar el estado de autenticación
 * Proporciona una interfaz reactiva para el estado PRO del usuario
 */

import { useState, useEffect, useCallback } from 'react';
import AuthService, { UserSubscription } from '../services/AuthService';

interface UseAuthReturn {
  isAuthenticated: boolean;
  isPro: boolean;
  subscription: UserSubscription | null;
  isLoading: boolean;
  error: string | null;
  refreshAuthState: () => Promise<void>;
  clearAuth: () => void;
}

export const useAuth = (): UseAuthReturn => {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authService = AuthService.getInstance();

  const refreshAuthState = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const authState = await authService.verifyAuthStatus();
      setSubscription(authState);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al verificar autenticación';
      setError(errorMessage);
      console.error('Auth refresh error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [authService]);

  const clearAuth = useCallback(() => {
    authService.clearAuthState();
    setSubscription(null);
    setError(null);
  }, [authService]);

  useEffect(() => {
    // Cargar estado inicial
    const loadInitialState = async () => {
      // Primero intentar cargar desde localStorage
      const localState = authService.getLocalAuthState();
      if (localState) {
        setSubscription(localState);
        setIsLoading(false);
      }
      
      // Luego verificar con el servidor
      await refreshAuthState();
    };

    loadInitialState();

    // Escuchar cambios en el estado de autenticación
    const handleAuthUpdate = (event: CustomEvent) => {
      const newSubscription = event.detail as UserSubscription;
      setSubscription(newSubscription);
      setError(null);
    };

    const handleAuthCleared = () => {
      setSubscription(null);
      setError(null);
    };

    window.addEventListener('auth-state-updated', handleAuthUpdate as EventListener);
    window.addEventListener('auth-state-cleared', handleAuthCleared);

    return () => {
      window.removeEventListener('auth-state-updated', handleAuthUpdate as EventListener);
      window.removeEventListener('auth-state-cleared', handleAuthCleared);
    };
  }, [refreshAuthState, authService]);

  return {
    isAuthenticated: subscription !== null,
    isPro: subscription?.isPro === true,
    subscription,
    isLoading,
    error,
    refreshAuthState,
    clearAuth,
  };
};

export default useAuth;