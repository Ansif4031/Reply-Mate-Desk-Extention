import { useState, useEffect } from 'react';
import { BrowserService } from '../services/browser/browserService.js';
import { Logger } from '../services/logger.js';

/**
 * Custom hook providing access to Chrome Extension API services
 * @returns {object} { currentTab, isLoading, sendMessage, openTab }
 */
export const useChrome = () => {
  const [currentTab, setCurrentTab] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTab = async () => {
      try {
        const tab = await BrowserService.getCurrentTab();
        setCurrentTab(tab);
      } catch (err) {
        Logger.error('useChrome: Failed to fetch current active tab info', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTab();
  }, []);

  const sendMessage = async (message) => {
    return await BrowserService.sendMessage(message);
  };

  const injectAndSendMessage = async (tabId, message) => {
    return await BrowserService.injectAndSendMessage(tabId, message);
  };

  const openTab = async (url) => {
    return await BrowserService.openTab(url);
  };

  return {
    currentTab,
    isLoading,
    sendMessage,
    injectAndSendMessage,
    openTab,
  };
};
