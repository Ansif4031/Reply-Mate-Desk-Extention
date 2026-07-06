import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Create a robust Mock Chrome API object for testing
const mockChrome = {
  storage: {
    local: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
      clear: vi.fn()
    }
  },
  runtime: {
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn()
    },
    lastError: null
  },
  identity: {
    getAuthToken: vi.fn(),
    removeCachedAuthToken: vi.fn(),
    getProfileUserInfo: vi.fn()
  },
  tabs: {
    query: vi.fn(),
    create: vi.fn()
  }
};

global.chrome = mockChrome;
