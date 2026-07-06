import { StorageService } from './storageService.js';
import { Logger } from '../logger.js';

const CONFIGURATIONS_KEY = 'reply_mate_configurations';

export const WebsiteConfigurationRepository = {
  /**
   * Validates a website configuration object
   * @param {object} config 
   * @returns {boolean} True if valid, throws error otherwise
   */
  validate: (config) => {
    if (!config) {
      throw new Error('Configuration cannot be null or undefined');
    }
    if (!config.id) {
      throw new Error('Configuration must have an ID');
    }
    if (!config.domain) {
      throw new Error('Configuration must have a domain');
    }
    if (!config.selector) {
      throw new Error('Configuration must have a primary CSS Selector');
    }
    return true;
  },

  /**
   * Retrieves all configurations from storage
   * @returns {Promise<Array>}
   */
  findAll: async () => {
    try {
      const data = await StorageService.get(CONFIGURATIONS_KEY);
      return Array.isArray(data) ? data : [];
    } catch (err) {
      Logger.error('WebsiteConfigurationRepository.findAll failed:', err);
      return [];
    }
  },

  /**
   * Retrieves all configurations matched to a specific domain
   * @param {string} domain 
   * @returns {Promise<Array>}
   */
  findByDomain: async (domain) => {
    if (!domain) return [];
    const all = await WebsiteConfigurationRepository.findAll();
    return all.filter(c => c.domain === domain);
  },

  /**
   * Checks if a configuration with the given ID exists
   * @param {string} id 
   * @returns {Promise<boolean>}
   */
  exists: async (id) => {
    if (!id) return false;
    const all = await WebsiteConfigurationRepository.findAll();
    return all.some(c => c.id === id);
  },

  /**
   * Creates a new configuration entry
   * @param {object} config 
   * @returns {Promise<object>} The created configuration
   */
  create: async (config) => {
    WebsiteConfigurationRepository.validate(config);
    
    const all = await WebsiteConfigurationRepository.findAll();
    if (all.some(c => c.id === config.id)) {
      throw new Error(`Configuration with ID ${config.id} already exists`);
    }

    const updated = [...all, config];
    await StorageService.set(CONFIGURATIONS_KEY, updated);
    Logger.info(`WebsiteConfigurationRepository: Created configuration ${config.id} for domain ${config.domain}`);
    return config;
  },

  /**
   * Updates an existing configuration
   * @param {string} id 
   * @param {object} updates 
   * @returns {Promise<object>} The updated configuration
   */
  update: async (id, updates) => {
    if (!id) throw new Error('ID must be provided for update');
    
    const all = await WebsiteConfigurationRepository.findAll();
    const index = all.findIndex(c => c.id === id);
    
    if (index === -1) {
      throw new Error(`Configuration with ID ${id} not found`);
    }

    const original = all[index];
    const merged = { ...original, ...updates, id }; // Prevent ID overwrite
    WebsiteConfigurationRepository.validate(merged);

    all[index] = merged;
    await StorageService.set(CONFIGURATIONS_KEY, all);
    Logger.info(`WebsiteConfigurationRepository: Updated configuration ${id}`);
    return merged;
  },

  /**
   * Deletes a configuration by ID
   * @param {string} id 
   * @returns {Promise<boolean>} True if deleted, false if not found
   */
  delete: async (id) => {
    if (!id) return false;
    
    const all = await WebsiteConfigurationRepository.findAll();
    const initialLength = all.length;
    const filtered = all.filter(c => c.id !== id);
    
    if (filtered.length === initialLength) {
      Logger.warn(`WebsiteConfigurationRepository: Configuration ${id} not found for deletion`);
      return false;
    }

    await StorageService.set(CONFIGURATIONS_KEY, filtered);
    Logger.info(`WebsiteConfigurationRepository: Deleted configuration ${id}`);
    return true;
  },

  /**
   * Synchronizes data or triggers a change notification callback
   * Simply returns true since StorageService encapsulates local/localStorage fallbacks,
   * and chrome.storage.onChanged will handle live sync hooks.
   * @returns {Promise<boolean>}
   */
  sync: async () => {
    Logger.info('WebsiteConfigurationRepository: Synchronization triggered');
    return true;
  }
};
