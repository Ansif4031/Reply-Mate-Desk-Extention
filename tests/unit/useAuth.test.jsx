import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAuth } from '../../src/hooks/useAuth.js';
import { AuthProvider } from '../../src/context/AuthContext.jsx';

describe('useAuth hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    chrome.storage.local.get.mockResolvedValue({});
    chrome.storage.local.set.mockResolvedValue(true);
    chrome.storage.local.remove.mockResolvedValue(true);
    chrome.runtime.lastError = null;
    
    // Default mocks
    chrome.identity.getProfileUserInfo.mockImplementation((cb) => cb({ email: 'developer@replymate.com', id: '123' }));
    chrome.identity.getAuthToken.mockImplementation((opts, cb) => cb('mock_token'));
    chrome.identity.removeCachedAuthToken.mockImplementation((opts, cb) => cb());
  });

  const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

  it('exposes initial state and evaluates guest mode correctly', async () => {
    // Guest Profile Mock (empty email)
    chrome.identity.getProfileUserInfo.mockImplementation((cb) => cb({ email: '', id: '' }));
    chrome.storage.local.get.mockResolvedValue({ reply_mate_session: null });

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isLoading).toBe(true);

    // Wait for the checkChromeProfile useEffect to resolve
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isGuestMode).toBe(true); // Should detect Guest Mode
  });

  it('exposes Chrome profile details if signed into Chrome but not authorized yet', async () => {
    chrome.identity.getProfileUserInfo.mockImplementation((cb) => cb({ email: 'john@google.com', id: '777' }));
    // Fail silent auth to trigger "Continue As" panel
    chrome.identity.getAuthToken.mockImplementation((opts, cb) => {
      chrome.runtime.lastError = { message: 'Consent Required' };
      cb(null);
    });
    chrome.storage.local.get.mockResolvedValue({ reply_mate_session: null });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isGuestMode).toBe(false);
    expect(result.current.chromeProfile).not.toBeNull();
    expect(result.current.chromeProfile.email).toBe('john@google.com');
  });

  it('triggers interactive login successfully and stores session', async () => {
    chrome.identity.getAuthToken.mockImplementation((opts, cb) => cb('success_token'));

    const mockProfileResponse = {
      sub: 'google_user_999',
      email: 'john@google.com',
      name: 'John Doe',
      picture: 'https://avatar.jpg',
    };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockProfileResponse,
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.isAuthenticated).toBe(false);

    // Run login
    await act(async () => {
      await result.current.login();
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user.email).toBe('john@google.com');
  });
});
