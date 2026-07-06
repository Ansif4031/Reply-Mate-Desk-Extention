import { StorageService } from './storageService.js';

/**
 * StorageAdapter provides a clean boundaries wrapper on top of storage engines
 */
export const StorageAdapter = {
  get: async (key) => {
    return StorageService.get(key);
  },

  set: async (key, value) => {
    return StorageService.set(key, value);
  },

  remove: async (key) => {
    return StorageService.remove(key);
  },

  clear: async () => {
    return StorageService.clear();
  }
};
