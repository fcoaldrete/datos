/**
 * Ejemplo de integración de la solución para el prompt PRO
 * Muestra cómo usar los componentes y hooks creados
 */

import React, { useState, useEffect } from 'react';
import AppWithProCheck from './components/AppWithProCheck';
import { useAuth } from './hooks/useAuth';

// Componente principal de la aplicación
const MainApp: React.FC = () => {
  const { isPro, isLoading, subscription, refreshAuthState, error } = useAuth();
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <header style={{ marginBottom: '30px' }}>
        <h1>Cursor Desktop Application</h1>
        
        {/* Indicador de estado PRO */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 16px',
          backgroundColor: isPro ? '#e8f5e8' : '#fff3cd',
          border: `1px solid ${isPro ? '#4caf50' : '#ffc107'}`,
          borderRadius: '6px',
          marginTop: '10px'
        }}>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: isPro ? '#4caf50' : '#ffc107'
          }} />
          <span>
            {isLoading ? 'Verificando estado...' : 
             isPro ? 'Cursor PRO Activo' : 'Cursor Free'}
          </span>
          
          {subscription && (
            <span style={{ fontSize: '12px', color: '#666' }}>
              (Tipo: {subscription.subscriptionType})
            </span>
          )}
        </div>

        {error && (
          <div style={{
            marginTop: '10px',
            padding: '8px 12px',
            backgroundColor: '#ffebee',
            border: '1px solid #f44336',
            borderRadius: '4px',
            color: '#d32f2f',
            fontSize: '14px'
          }}>
            Error: {error}
          </div>
        )}
      </header>

      <main>
        <div style={{ marginBottom: '20px' }}>
          <h2>Funciones de la Aplicación</h2>
          
          {/* Funciones que requieren PRO */}
          <div style={{ marginBottom: '15px' }}>
            <h3>Funciones PRO</h3>
            <button
              disabled={!isPro}
              style={{
                padding: '10px 20px',
                backgroundColor: isPro ? '#007AFF' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: isPro ? 'pointer' : 'not-allowed',
                marginRight: '10px'
              }}
            >
              AI Code Generation
            </button>
            <button
              disabled={!isPro}
              style={{
                padding: '10px 20px',
                backgroundColor: isPro ? '#007AFF' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: isPro ? 'pointer' : 'not-allowed',
                marginRight: '10px'
              }}
            >
              Advanced Refactoring
            </button>
            <button
              disabled={!isPro}
              style={{
                padding: '10px 20px',
                backgroundColor: isPro ? '#007AFF' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: isPro ? 'pointer' : 'not-allowed'
              }}
            >
              Team Collaboration
            </button>
          </div>

          {/* Funciones gratuitas */}
          <div>
            <h3>Funciones Gratuitas</h3>
            <button style={{
              padding: '10px 20px',
              backgroundColor: '#34C759',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              marginRight: '10px'
            }}>
              Editor de Código
            </button>
            <button style={{
              padding: '10px 20px',
              backgroundColor: '#34C759',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              marginRight: '10px'
            }}>
              Syntax Highlighting
            </button>
            <button style={{
              padding: '10px 20px',
              backgroundColor: '#34C759',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }}>
              Basic Autocomplete
            </button>
          </div>
        </div>

        {/* Panel de control */}
        <div style={{
          padding: '20px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          marginTop: '20px'
        }}>
          <h3>Control de Estado PRO</h3>
          <p style={{ marginBottom: '15px', color: '#666' }}>
            Usa estos controles para verificar y actualizar tu estado de suscripción PRO.
          </p>
          
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={refreshAuthState}
              disabled={isLoading}
              style={{
                padding: '10px 20px',
                backgroundColor: '#007AFF',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1
              }}
            >
              {isLoading ? 'Verificando...' : 'Verificar Estado PRO'}
            </button>
            
            <button
              onClick={() => setShowSettings(true)}
              style={{
                padding: '10px 20px',
                backgroundColor: '#34C759',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              Ir a Configuración Web
            </button>
          </div>

          {subscription && (
            <div style={{
              marginTop: '15px',
              padding: '10px',
              backgroundColor: 'white',
              borderRadius: '4px',
              fontSize: '14px'
            }}>
              <strong>Información de Suscripción:</strong>
              <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
                <li>Tipo: {subscription.subscriptionType}</li>
                <li>Estado PRO: {subscription.isPro ? 'Activo' : 'Inactivo'}</li>
                <li>Última sincronización: {new Date(subscription.lastSyncedAt).toLocaleString()}</li>
                {subscription.expiresAt && (
                  <li>Expira: {new Date(subscription.expiresAt).toLocaleString()}</li>
                )}
              </ul>
            </div>
          )}
        </div>
      </main>

      {/* Modal de configuración */}
      {showSettings && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '10px',
            maxWidth: '400px',
            textAlign: 'center'
          }}>
            <h3>Ir a Configuración Web</h3>
            <p style={{ marginBottom: '20px', color: '#666' }}>
              Para gestionar tu suscripción PRO, serás redirigido a la configuración web de Cursor.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                onClick={() => {
                  window.open('https://cursor.com/settings', '_blank');
                  setShowSettings(false);
                }}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#007AFF',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
              >
                Abrir Configuración
              </button>
              <button
                onClick={() => setShowSettings(false)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#ccc',
                  color: '#333',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Componente raíz que incluye la verificación PRO
const App: React.FC = () => {
  const [shouldShowProPrompt, setShouldShowProPrompt] = useState(false);

  // Simular condiciones donde se mostraría el prompt
  useEffect(() => {
    // Por ejemplo, mostrar el prompt cuando se intenta usar una función PRO
    const handleProFeatureAttempt = () => {
      setShouldShowProPrompt(true);
    };

    // Escuchar eventos personalizados de la aplicación
    window.addEventListener('pro-feature-attempted', handleProFeatureAttempt);
    
    return () => {
      window.removeEventListener('pro-feature-attempted', handleProFeatureAttempt);
    };
  }, []);

  return (
    <AppWithProCheck showProPrompt={shouldShowProPrompt}>
      <MainApp />
    </AppWithProCheck>
  );
};

export default App;