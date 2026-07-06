import { Logger } from '../logger.js';
import { ErrorHandler } from '../errorHandler.js';

const isChromeStorageAvailable = () => {
  return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
};

export const StorageService = {
  /**
   * Retrieves a value from storage
   * @param {string} key 
   * @returns {Promise<any>}
   */
  get: async (key) => {
    try {
      if (isChromeStorageAvailable()) {
        const result = await chrome.storage.local.get(key);
        Logger.debug(`Storage get: ${key}`, result[key]);
        return result[key] !== undefined ? result[key] : null;
      } else {
        const value = localStorage.getItem(key);
        Logger.debug(`Storage (localStorage) get: ${key}`, value);
        return value ? JSON.parse(value) : null;
      }
    } catch (error) {
      ErrorHandler.handle(error, `Failed to get item from storage for key: ${key}`);
      return null;
    }
  },

  /**
   * Sets a value in storage
   * @param {string} key 
   * @param {any} value 
   * @returns {Promise<boolean>}
   */
  set: async (key, value) => {
    try {
      if (isChromeStorageAvailable()) {
        await chrome.storage.local.set({ [key]: value });
        Logger.debug(`Storage set: ${key}`, value);
        return true;
      } else {
        localStorage.setItem(key, JSON.stringify(value));
        Logger.debug(`Storage (localStorage) set: ${key}`, value);
        return true;
      }
    } catch (error) {
      ErrorHandler.handle(error, `Failed to set item in storage for key: ${key}`);
      return false;
    }
  },

  /**
   * Removes a key from storage
   * @param {string} key 
   * @returns {Promise<boolean>}
   */
  remove: async (key) => {
    try {
      if (isChromeStorageAvailable()) {
        await chrome.storage.local.remove(key);
        Logger.debug(`Storage remove: ${key}`);
        return true;
      } else {
        localStorage.removeItem(key);
        Logger.debug(`Storage (localStorage) remove: ${key}`);
        return true;
      }
    } catch (error) {
      ErrorHandler.handle(error, `Failed to remove item from storage for key: ${key}`);
      return false;
    }
  },

  /**
   * Clears all values in storage
   * @returns {Promise<boolean>}
   */
  clear: async () => {
    try {
      if (isChromeStorageAvailable()) {
        await chrome.storage.local.clear();
        Logger.debug('Storage cleared');
        return true;
      } else {
        localStorage.clear();
        Logger.debug('Storage (localStorage) cleared');
        return true;
      }
    } catch (error) {
      ErrorHandler.handle(error, 'Failed to clear storage');
      return false;
    }
  }
};
