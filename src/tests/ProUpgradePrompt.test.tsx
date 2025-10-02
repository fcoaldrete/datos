/**
 * Tests para validar la solución del prompt PRO
 * Verifica que el prompt no se muestre incorrectamente a usuarios PRO
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProUpgradePrompt from '../components/ProUpgradePrompt';
import AuthService from '../services/AuthService';

// Mock del AuthService
jest.mock('../services/AuthService');
const mockAuthService = AuthService as jest.Mocked<typeof AuthService>;

// Mock de localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock de window.open
Object.defineProperty(window, 'open', {
  value: jest.fn(),
  writable: true,
});

describe('ProUpgradePrompt', () => {
  let mockAuthServiceInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockAuthServiceInstance = {
      getLocalAuthState: jest.fn(),
      verifyAuthStatus: jest.fn(),
      forceSyncAuthState: jest.fn(),
    };
    
    mockAuthService.getInstance.mockReturnValue(mockAuthServiceInstance);
    
    // Mock de addEventListener y removeEventListener
    window.addEventListener = jest.fn();
    window.removeEventListener = jest.fn();
  });

  describe('Usuario PRO', () => {
    beforeEach(() => {
      const proSubscription = {
        isPro: true,
        subscriptionType: 'pro' as const,
        lastSyncedAt: new Date().toISOString(),
      };
      
      mockAuthServiceInstance.getLocalAuthState.mockReturnValue(proSubscription);
      mockAuthServiceInstance.verifyAuthStatus.mockResolvedValue(proSubscription);
    });

    test('no debe mostrar el prompt a un usuario PRO', async () => {
      render(<ProUpgradePrompt />);
      
      // Esperar a que se complete la verificación
      await waitFor(() => {
        expect(mockAuthServiceInstance.verifyAuthStatus).toHaveBeenCalled();
      });
      
      // El prompt no debe estar visible
      expect(screen.queryByText('Actualizar a Cursor PRO')).not.toBeInTheDocument();
    });

    test('debe ocultarse si se detecta estado PRO después de la verificación', async () => {
      // Inicialmente sin estado local
      mockAuthServiceInstance.getLocalAuthState.mockReturnValue(null);
      
      const { rerender } = render(<ProUpgradePrompt forceShow={true} />);
      
      // Inicialmente debería mostrar el prompt
      expect(screen.getByText('Actualizar a Cursor PRO')).toBeInTheDocument();
      
      // Simular que la verificación del servidor devuelve estado PRO
      const proSubscription = {
        isPro: true,
        subscriptionType: 'pro' as const,
        lastSyncedAt: new Date().toISOString(),
      };
      
      mockAuthServiceInstance.verifyAuthStatus.mockResolvedValue(proSubscription);
      
      // Rerender para activar la verificación
      rerender(<ProUpgradePrompt forceShow={false} />);
      
      await waitFor(() => {
        expect(screen.queryByText('Actualizar a Cursor PRO')).not.toBeInTheDocument();
      });
    });
  });

  describe('Usuario Free', () => {
    beforeEach(() => {
      const freeSubscription = {
        isPro: false,
        subscriptionType: 'free' as const,
        lastSyncedAt: new Date().toISOString(),
      };
      
      mockAuthServiceInstance.getLocalAuthState.mockReturnValue(freeSubscription);
      mockAuthServiceInstance.verifyAuthStatus.mockResolvedValue(freeSubscription);
    });

    test('debe mostrar el prompt a un usuario Free', async () => {
      render(<ProUpgradePrompt />);
      
      await waitFor(() => {
        expect(screen.getByText('Actualizar a Cursor PRO')).toBeInTheDocument();
      });
    });

    test('debe permitir cerrar el prompt', async () => {
      const onClose = jest.fn();
      render(<ProUpgradePrompt onClose={onClose} />);
      
      await waitFor(() => {
        expect(screen.getByText('Actualizar a Cursor PRO')).toBeInTheDocument();
      });
      
      const closeButton = screen.getByText('Cerrar');
      fireEvent.click(closeButton);
      
      expect(onClose).toHaveBeenCalled();
    });

    test('debe abrir la página de configuración al hacer clic en actualizar', async () => {
      const onUpgrade = jest.fn();
      render(<ProUpgradePrompt onUpgrade={onUpgrade} />);
      
      await waitFor(() => {
        expect(screen.getByText('Actualizar a Cursor PRO')).toBeInTheDocument();
      });
      
      const upgradeButton = screen.getByText('Actualizar a PRO');
      fireEvent.click(upgradeButton);
      
      expect(window.open).toHaveBeenCalledWith('https://cursor.com/settings', '_blank');
      expect(onUpgrade).toHaveBeenCalled();
    });
  });

  describe('Verificación de estado', () => {
    test('debe mostrar botón de verificación cuando hay suscripción local', async () => {
      const subscription = {
        isPro: false,
        subscriptionType: 'free' as const,
        lastSyncedAt: new Date().toISOString(),
      };
      
      mockAuthServiceInstance.getLocalAuthState.mockReturnValue(subscription);
      mockAuthServiceInstance.verifyAuthStatus.mockResolvedValue(subscription);
      
      render(<ProUpgradePrompt />);
      
      await waitFor(() => {
        expect(screen.getByText('Verificar Estado PRO')).toBeInTheDocument();
      });
    });

    test('debe actualizar el estado al hacer clic en verificar', async () => {
      const initialSubscription = {
        isPro: false,
        subscriptionType: 'free' as const,
        lastSyncedAt: new Date().toISOString(),
      };
      
      const updatedSubscription = {
        isPro: true,
        subscriptionType: 'pro' as const,
        lastSyncedAt: new Date().toISOString(),
      };
      
      mockAuthServiceInstance.getLocalAuthState.mockReturnValue(initialSubscription);
      mockAuthServiceInstance.verifyAuthStatus.mockResolvedValue(initialSubscription);
      mockAuthServiceInstance.forceSyncAuthState.mockResolvedValue(updatedSubscription);
      
      render(<ProUpgradePrompt />);
      
      await waitFor(() => {
        expect(screen.getByText('Verificar Estado PRO')).toBeInTheDocument();
      });
      
      const verifyButton = screen.getByText('Verificar Estado PRO');
      fireEvent.click(verifyButton);
      
      await waitFor(() => {
        expect(mockAuthServiceInstance.forceSyncAuthState).toHaveBeenCalled();
      });
    });
  });

  describe('Manejo de errores', () => {
    test('debe manejar errores de verificación gracefully', async () => {
      mockAuthServiceInstance.getLocalAuthState.mockReturnValue(null);
      mockAuthServiceInstance.verifyAuthStatus.mockRejectedValue(new Error('Network error'));
      
      render(<ProUpgradePrompt />);
      
      await waitFor(() => {
        // Debe mostrar el prompt en caso de error, pero sin crashear
        expect(screen.getByText('Actualizar a Cursor PRO')).toBeInTheDocument();
      });
    });

    test('debe ser conservador y no mostrar prompt si hay error y estado local PRO', async () => {
      const proSubscription = {
        isPro: true,
        subscriptionType: 'pro' as const,
        lastSyncedAt: new Date().toISOString(),
      };
      
      mockAuthServiceInstance.getLocalAuthState.mockReturnValue(proSubscription);
      mockAuthServiceInstance.verifyAuthStatus.mockRejectedValue(new Error('Network error'));
      
      render(<ProUpgradePrompt />);
      
      await waitFor(() => {
        // No debe mostrar el prompt si hay estado local PRO, incluso con error
        expect(screen.queryByText('Actualizar a Cursor PRO')).not.toBeInTheDocument();
      });
    });
  });

  describe('Eventos de autenticación', () => {
    test('debe escuchar eventos de actualización de estado', () => {
      render(<ProUpgradePrompt />);
      
      expect(window.addEventListener).toHaveBeenCalledWith(
        'auth-state-updated',
        expect.any(Function)
      );
      expect(window.addEventListener).toHaveBeenCalledWith(
        'auth-state-cleared',
        expect.any(Function)
      );
    });

    test('debe limpiar event listeners al desmontarse', () => {
      const { unmount } = render(<ProUpgradePrompt />);
      
      unmount();
      
      expect(window.removeEventListener).toHaveBeenCalledWith(
        'auth-state-updated',
        expect.any(Function)
      );
      expect(window.removeEventListener).toHaveBeenCalledWith(
        'auth-state-cleared',
        expect.any(Function)
      );
    });
  });
});

describe('Casos de integración', () => {
  test('escenario completo: usuario actualiza a PRO en web y desktop se sincroniza', async () => {
    const mockAuthServiceInstance = {
      getLocalAuthState: jest.fn(),
      verifyAuthStatus: jest.fn(),
      forceSyncAuthState: jest.fn(),
    };
    
    mockAuthService.getInstance.mockReturnValue(mockAuthServiceInstance);
    
    // Estado inicial: usuario free
    const freeSubscription = {
      isPro: false,
      subscriptionType: 'free' as const,
      lastSyncedAt: new Date().toISOString(),
    };
    
    mockAuthServiceInstance.getLocalAuthState.mockReturnValue(freeSubscription);
    mockAuthServiceInstance.verifyAuthStatus.mockResolvedValue(freeSubscription);
    
    const { rerender } = render(<ProUpgradePrompt />);
    
    // Verificar que se muestra el prompt inicialmente
    await waitFor(() => {
      expect(screen.getByText('Actualizar a Cursor PRO')).toBeInTheDocument();
    });
    
    // Simular que el usuario actualiza a PRO en la web
    const proSubscription = {
      isPro: true,
      subscriptionType: 'pro' as const,
      lastSyncedAt: new Date().toISOString(),
    };
    
    // Simular evento de actualización de estado
    const event = new CustomEvent('auth-state-updated', { detail: proSubscription });
    window.dispatchEvent(event);
    
    // Rerender para aplicar el cambio
    rerender(<ProUpgradePrompt />);
    
    // Verificar que el prompt se oculta
    await waitFor(() => {
      expect(screen.queryByText('Actualizar a Cursor PRO')).not.toBeInTheDocument();
    });
  });
});