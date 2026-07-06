import { useState, useEffect } from 'react';
import { StorageService } from '../services/storage/storageService.js';
import { Logger } from '../services/logger.js';

/**
 * Custom hook to reactively manage values in Chrome/local storage
 * @param {string} key 
 * @param {any} initialValue 
 * @returns {[any, Function, boolean]}
 */
export const useStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(initialValue);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadValue = async () => {
      try {
        const val = await StorageService.get(key);
        if (val !== null) {
          setStoredValue(val);
        }
      } catch (err) {
        Logger.error(`useStorage: Error loading key ${key}`, err);
      } finally {
        setIsLoading(false);
      }
    };
    loadValue();
  }, [key]);

  const setValue = async (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      await StorageService.set(key, valueToStore);
    } catch (err) {
      Logger.error(`useStorage: Error writing key ${key}`, err);
    }
  };

  return [storedValue, setValue, isLoading];
};
