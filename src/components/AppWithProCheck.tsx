/**
 * AppWithProCheck - Componente principal que integra la verificación PRO
 * Evita mostrar el prompt de upgrade cuando el usuario ya es PRO
 */

import React, { useState, useEffect } from 'react';
import ProUpgradePrompt from './ProUpgradePrompt';
import useAuth from '../hooks/useAuth';

interface AppWithProCheckProps {
  children: React.ReactNode;
  showProPrompt?: boolean;
}

const AppWithProCheck: React.FC<AppWithProCheckProps> = ({ 
  children, 
  showProPrompt = false 
}) => {
  const { isPro, isLoading, subscription, refreshAuthState } = useAuth();
  const [shouldShowPrompt, setShouldShowPrompt] = useState(false);
  const [hasCheckedInitialState, setHasCheckedInitialState] = useState(false);

  useEffect(() => {
    // Solo mostrar el prompt después de verificar el estado inicial
    if (!isLoading && hasCheckedInitialState) {
      // Mostrar prompt solo si:
      // 1. Se solicita explícitamente (showProPrompt = true)
      // 2. Y el usuario NO es PRO
      // 3. Y hay una sesión autenticada (para evitar spam a usuarios no logueados)
      setShouldShowPrompt(showProPrompt && !isPro && subscription !== null);
    }
  }, [isPro, isLoading, showProPrompt, subscription, hasCheckedInitialState]);

  useEffect(() => {
    // Marcar que hemos verificado el estado inicial
    if (!isLoading) {
      setHasCheckedInitialState(true);
    }
  }, [isLoading]);

  const handleProPromptClose = () => {
    setShouldShowPrompt(false);
  };

  const handleProUpgrade = () => {
    setShouldShowPrompt(false);
    // Después de que el usuario vaya a actualizar, esperar un poco y verificar de nuevo
    setTimeout(() => {
      refreshAuthState();
    }, 2000);
  };

  return (
    <>
      {children}
      
      {/* Solo mostrar el prompt si realmente debe mostrarse */}
      {shouldShowPrompt && (
        <ProUpgradePrompt
          onClose={handleProPromptClose}
          onUpgrade={handleProUpgrade}
        />
      )}
      
      {/* Indicador de estado PRO para debugging (solo en desarrollo) */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{
          position: 'fixed',
          top: '10px',
          left: '10px',
          background: isPro ? '#4CAF50' : '#FF9800',
          color: 'white',
          padding: '8px 12px',
          borderRadius: '4px',
          fontSize: '12px',
          fontFamily: 'monospace',
          zIndex: 10000,
          opacity: 0.8
        }}>
          {isLoading ? 'Verificando...' : `PRO: ${isPro ? 'SÍ' : 'NO'}`}
          {subscription && (
            <div style={{ fontSize: '10px', marginTop: '2px' }}>
              Tipo: {subscription.subscriptionType}
              <br />
              Sync: {new Date(subscription.lastSyncedAt).toLocaleTimeString()}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default AppWithProCheck;