/**
 * Utilidades para manejar el almacenamiento local de manera robusta
 * Incluye manejo de errores y fallbacks para diferentes entornos
 */

interface StorageItem<T> {
  value: T;
  timestamp: number;
  version: string;
}

class StorageManager {
  private static readonly VERSION = '1.0.0';
  
  /**
   * Guarda un valor en localStorage con metadatos
   */
  static setItem<T>(key: string, value: T): boolean {
    try {
      const item: StorageItem<T> = {
        value,
        timestamp: Date.now(),
        version: this.VERSION,
      };
      
      localStorage.setItem(key, JSON.stringify(item));
      return true;
    } catch (error) {
      console.error(`Error saving to localStorage (${key}):`, error);
      return false;
    }
  }

  /**
   * Obtiene un valor de localStorage con validación
   */
  static getItem<T>(key: string): T | null {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return null;

      const item: StorageItem<T> = JSON.parse(stored);
      
      // Validar versión (para migraciones futuras)
      if (item.version !== this.VERSION) {
        console.warn(`Storage version mismatch for ${key}. Expected ${this.VERSION}, got ${item.version}`);
        // Por ahora, simplemente usar el valor, pero en el futuro podríamos migrar
      }

      return item.value;
    } catch (error) {
      console.error(`Error reading from localStorage (${key}):`, error);
      return null;
    }
  }

  /**
   * Elimina un elemento del localStorage
   */
  static removeItem(key: string): boolean {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Error removing from localStorage (${key}):`, error);
      return false;
    }
  }

  /**
   * Verifica si un elemento existe y no ha expirado
   */
  static isItemValid(key: string, maxAgeMs: number): boolean {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return false;

      const item: StorageItem<any> = JSON.parse(stored);
      const age = Date.now() - item.timestamp;
      
      return age <= maxAgeMs;
    } catch (error) {
      console.error(`Error validating localStorage item (${key}):`, error);
      return false;
    }
  }

  /**
   * Obtiene la edad de un elemento en milisegundos
   */
  static getItemAge(key: string): number | null {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return null;

      const item: StorageItem<any> = JSON.parse(stored);
      return Date.now() - item.timestamp;
    } catch (error) {
      console.error(`Error getting item age (${key}):`, error);
      return null;
    }
  }

  /**
   * Limpia elementos expirados del localStorage
   */
  static cleanExpiredItems(maxAgeMs: number): number {
    let cleanedCount = 0;
    
    try {
      const keys = Object.keys(localStorage);
      
      for (const key of keys) {
        if (key.startsWith('cursor_')) {
          if (!this.isItemValid(key, maxAgeMs)) {
            this.removeItem(key);
            cleanedCount++;
          }
        }
      }
    } catch (error) {
      console.error('Error cleaning expired items:', error);
    }
    
    return cleanedCount;
  }

  /**
   * Verifica si localStorage está disponible
   */
  static isAvailable(): boolean {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Obtiene información sobre el uso del localStorage
   */
  static getStorageInfo(): { available: boolean; used: number; total: number } {
    if (!this.isAvailable()) {
      return { available: false, used: 0, total: 0 };
    }

    try {
      let used = 0;
      for (const key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          used += localStorage[key].length + key.length;
        }
      }

      // Estimar el límite total (generalmente 5-10MB)
      const total = 5 * 1024 * 1024; // 5MB por defecto

      return { available: true, used, total };
    } catch (error) {
      return { available: true, used: 0, total: 0 };
    }
  }
}

export default StorageManager;