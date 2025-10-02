/**
 * ProUpgradePrompt - Componente que maneja el prompt de actualización a PRO
 * Incluye lógica mejorada para evitar mostrar el prompt cuando el usuario ya es PRO
 */

import React, { useState, useEffect } from 'react';
import AuthService, { UserSubscription } from '../services/AuthService';

interface ProUpgradePromptProps {
  onClose?: () => void;
  onUpgrade?: () => void;
  forceShow?: boolean; // Para testing
}

const ProUpgradePrompt: React.FC<ProUpgradePromptProps> = ({
  onClose,
  onUpgrade,
  forceShow = false
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userSubscription, setUserSubscription] = useState<UserSubscription | null>(null);
  const [lastSyncAttempt, setLastSyncAttempt] = useState<Date | null>(null);

  const authService = AuthService.getInstance();

  useEffect(() => {
    checkProStatus();
    
    // Escuchar cambios en el estado de autenticación
    const handleAuthUpdate = (event: CustomEvent) => {
      const subscription = event.detail as UserSubscription;
      setUserSubscription(subscription);
      
      // Si el usuario es PRO, ocultar el prompt
      if (subscription.isPro) {
        setIsVisible(false);
      }
    };

    const handleAuthCleared = () => {
      setUserSubscription(null);
      setIsVisible(false);
    };

    window.addEventListener('auth-state-updated', handleAuthUpdate as EventListener);
    window.addEventListener('auth-state-cleared', handleAuthCleared);

    return () => {
      window.removeEventListener('auth-state-updated', handleAuthUpdate as EventListener);
      window.removeEventListener('auth-state-cleared', handleAuthCleared);
    };
  }, []);

  const checkProStatus = async () => {
    setIsLoading(true);
    setLastSyncAttempt(new Date());
    
    try {
      // Primero verificar estado local
      const localState = authService.getLocalAuthState();
      if (localState) {
        setUserSubscription(localState);
        
        // Si el estado local indica que es PRO, no mostrar el prompt
        if (localState.isPro && !forceShow) {
          setIsVisible(false);
          setIsLoading(false);
          return;
        }
      }

      // Verificar con el servidor para obtener el estado más actualizado
      const serverState = await authService.verifyAuthStatus();
      if (serverState) {
        setUserSubscription(serverState);
        
        // Si el servidor confirma que es PRO, ocultar el prompt
        if (serverState.isPro && !forceShow) {
          setIsVisible(false);
        } else if (!serverState.isPro) {
          // Solo mostrar si definitivamente NO es PRO
          setIsVisible(true);
        }
      } else {
        // No hay autenticación, mostrar prompt
        setIsVisible(true);
      }
    } catch (error) {
      console.error('Error checking PRO status:', error);
      
      // En caso de error, ser conservador y no mostrar el prompt
      // a menos que estemos seguros de que no es PRO
      if (!userSubscription?.isPro) {
        setIsVisible(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    setIsLoading(true);
    try {
      const refreshedState = await authService.forceSyncAuthState();
      if (refreshedState?.isPro) {
        setIsVisible(false);
        // Mostrar mensaje de confirmación
        showSuccessMessage('Estado PRO confirmado y sincronizado correctamente');
      }
    } catch (error) {
      console.error('Error refreshing status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const showSuccessMessage = (message: string) => {
    // Crear notificación temporal
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #4CAF50;
      color: white;
      padding: 12px 24px;
      border-radius: 8px;
      z-index: 10000;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 3000);
  };

  const handleClose = () => {
    setIsVisible(false);
    onClose?.();
  };

  const handleUpgrade = () => {
    // Abrir página de upgrade en el navegador
    window.open('https://cursor.com/settings', '_blank');
    onUpgrade?.();
  };

  // No renderizar nada si está cargando o no debe ser visible
  if (isLoading || !isVisible) {
    return null;
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '32px',
        maxWidth: '480px',
        width: '90%',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
        textAlign: 'center'
      }}>
        <div style={{
          fontSize: '24px',
          fontWeight: '600',
          marginBottom: '16px',
          color: '#1a1a1a'
        }}>
          Actualizar a Cursor PRO
        </div>
        
        <div style={{
          fontSize: '16px',
          color: '#666',
          marginBottom: '24px',
          lineHeight: '1.5'
        }}>
          {userSubscription ? (
            <>
              <p>Detectamos que podrías tener una suscripción PRO, pero el estado no está sincronizado correctamente.</p>
              <p style={{ fontSize: '14px', marginTop: '12px' }}>
                Última sincronización: {userSubscription.lastSyncedAt ? 
                  new Date(userSubscription.lastSyncedAt).toLocaleString() : 'Nunca'}
              </p>
            </>
          ) : (
            <p>Desbloquea todas las funciones premium de Cursor con una suscripción PRO.</p>
          )}
        </div>

        <div style={{
          display: 'flex',
          gap: '12px',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          {userSubscription && (
            <button
              onClick={handleRefreshStatus}
              disabled={isLoading}
              style={{
                padding: '12px 24px',
                backgroundColor: '#007AFF',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '500',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1,
                transition: 'all 0.2s'
              }}
            >
              {isLoading ? 'Verificando...' : 'Verificar Estado PRO'}
            </button>
          )}
          
          <button
            onClick={handleUpgrade}
            style={{
              padding: '12px 24px',
              backgroundColor: '#34C759',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {userSubscription ? 'Ir a Configuración' : 'Actualizar a PRO'}
          </button>
          
          <button
            onClick={handleClose}
            style={{
              padding: '12px 24px',
              backgroundColor: 'transparent',
              color: '#666',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            Cerrar
          </button>
        </div>

        {lastSyncAttempt && (
          <div style={{
            marginTop: '16px',
            fontSize: '12px',
            color: '#999'
          }}>
            Último intento de sincronización: {lastSyncAttempt.toLocaleTimeString()}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProUpgradePrompt;