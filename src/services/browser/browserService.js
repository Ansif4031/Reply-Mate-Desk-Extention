import { Logger } from '../logger.js';
import { ErrorHandler } from '../errorHandler.js';

const isChromeRuntimeAvailable = () => {
  return typeof chrome !== 'undefined' && chrome.runtime;
};

const isChromeTabsAvailable = () => {
  return typeof chrome !== 'undefined' && chrome.tabs;
};

export const BrowserService = {
  /**
   * Retrieves the currently active tab
   * @returns {Promise<any>}
   */
  getCurrentTab: async () => {
    try {
      if (isChromeTabsAvailable()) {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const tab = Array.isArray(tabs) ? tabs[0] : null;
        return tab || null;
      }
      Logger.debug('BrowserService.getCurrentTab (fallback) returning mock tab');
      return { id: 1, url: window.location.href, title: document.title };
    } catch (error) {
      ErrorHandler.handle(error, 'Failed to get current tab');
      return null;
    }
  },

  /**
   * Sends a message to the extension runtime (e.g. background script)
   * @param {any} message 
   * @returns {Promise<any>}
   */
  sendMessage: async (message) => {
    try {
      if (isChromeRuntimeAvailable()) {
        Logger.debug('BrowserService sending extension message', message);
        return await chrome.runtime.sendMessage(message);
      }
      Logger.debug('BrowserService (fallback) simulation for message', message);
      return { success: true, message: 'Message delivery simulated' };
    } catch (error) {
      // It's normal to get errors if receiver is not registered, return gracefully
      Logger.warn(`BrowserService.sendMessage warn: ${error.message}`);
      return { success: false, error: error.message };
    }
  },

  /**
   * Registers a listener for messages from other parts of the extension
   * @param {Function} callback 
   */
  onMessageAddListener: (callback) => {
    if (isChromeRuntimeAvailable()) {
      chrome.runtime.onMessage.addListener(callback);
    } else {
      Logger.debug('BrowserService (fallback) register runtime message listener');
      // Simple window event mapping for local simulation if needed
      window.addEventListener('message-mock', callback);
    }
  },

  /**
   * Unregisters a listener for messages
   * @param {Function} callback 
   */
  onMessageRemoveListener: (callback) => {
    if (isChromeRuntimeAvailable()) {
      chrome.runtime.onMessage.removeListener(callback);
    } else {
      Logger.debug('BrowserService (fallback) unregister runtime message listener');
      window.removeEventListener('message-mock', callback);
    }
  },

  /**
   * Opens a new tab or window
   * @param {string} url 
   * @returns {Promise<any>}
   */
  openTab: async (url) => {
    try {
      if (isChromeTabsAvailable()) {
        return await chrome.tabs.create({ url });
      }
      Logger.debug(`BrowserService (fallback) opening URL: ${url}`);
      return window.open(url, '_blank');
    } catch (error) {
      ErrorHandler.handle(error, `Failed to open tab for URL: ${url}`);
      return null;
    }
  },

  /**
   * Sends a message to the content script of a specific tab
   * @param {number} tabId 
   * @param {any} message 
   * @returns {Promise<any>}
   */
  sendMessageToTab: async (tabId, message) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.tabs && tabId) {
        Logger.debug(`BrowserService: Sending message to tab ${tabId}`, message);
        return await new Promise((resolve) => {
          chrome.tabs.sendMessage(tabId, message, (response) => {
            const err = chrome.runtime.lastError;
            if (err) {
              const isNoReceiver = err.message.includes('Could not establish connection') || err.message.includes('receiving end does not exist');
              resolve({ success: false, error: err.message, noReceiver: isNoReceiver });
            } else {
              resolve({ success: true, data: response });
            }
          });
        });
      }
      return { success: false, error: 'chrome.tabs is unavailable or tabId is null' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Sends message to tab content script, automatically injecting content.js if missing
   * @param {number} tabId 
   * @param {any} message 
   * @returns {Promise<any>}
   */
  injectAndSendMessage: async (tabId, message) => {
    Logger.info(`BrowserService: Attempting to notify tab ${tabId}...`);
    let res = await BrowserService.sendMessageToTab(tabId, message);
    
    if (!res.success && res.noReceiver) {
      Logger.warn(`BrowserService: Content script not loaded on tab ${tabId}. Injecting dynamically...`);
      try {
        if (typeof chrome !== 'undefined' && chrome.scripting) {
          await chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
          });
          Logger.info(`BrowserService: Dynamically injected content.js. Waiting 100ms...`);
          await new Promise(resolve => setTimeout(resolve, 100));
          res = await BrowserService.sendMessageToTab(tabId, message);
        } else {
          Logger.error('BrowserService: chrome.scripting API is not available in this context');
        }
      } catch (err) {
        Logger.error('BrowserService: Dynamic injection failed:', err);
        return { success: false, error: `Dynamic injection failed: ${err.message}` };
      }
    }
    
    return res;
  }
};
