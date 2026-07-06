import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from '../../src/services/auth/authService.js';

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    chrome.runtime.lastError = null;
    
    // Default mocks
    chrome.identity.getProfileUserInfo.mockImplementation((cb) => cb({ email: 'developer@replymate.com', id: '123' }));
    chrome.identity.getAuthToken.mockImplementation((opts, cb) => cb('mock_token'));
    chrome.identity.removeCachedAuthToken.mockImplementation((opts, cb) => cb());
  });

  it('getChromeAccountEmail returns null if no user is signed into Chrome (Guest Mode)', async () => {
    chrome.identity.getProfileUserInfo.mockImplementation((cb) => cb({ email: '', id: '' }));
    
    const email = await AuthService.getChromeAccountEmail();
    expect(email).toBeNull();
  });

  it('getChromeAccountEmail returns email if user is signed into Chrome', async () => {
    const email = await AuthService.getChromeAccountEmail();
    expect(email).toBe('developer@replymate.com');
  });

  it('login falls back to local session if getAuthToken fails but Chrome account is signed in', async () => {
    chrome.identity.getAuthToken.mockImplementation((opts, cb) => {
      chrome.runtime.lastError = { message: 'bad client id: {0}' };
      cb(null);
    });

    const result = await AuthService.login();
    expect(result).not.toBeNull();
    expect(result.token).toContain('local_chrome_session_');
    expect(result.user.email).toBe('developer@replymate.com');
  });

  it('login returns null if no Chrome Google account is signed in (Guest Mode)', async () => {
    chrome.identity.getProfileUserInfo.mockImplementation((cb) => cb({ email: '', id: '' }));
    
    const result = await AuthService.login();
    expect(result).toBeNull();
  });

  it('login succeeds and caches session if identity token is acquired and userinfo resolves', async () => {
    chrome.identity.getAuthToken.mockImplementation((opts, cb) => cb('valid_oauth_token'));

    const mockProfileResponse = {
      sub: 'google_user_999',
      email: 'user@gmail.com',
      name: 'Real Google User',
      picture: 'https://lh3.googleusercontent.com/avatar.jpg',
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockProfileResponse,
    });
    global.fetch = fetchMock;

    chrome.storage.local.set.mockResolvedValue(true);

    const session = await AuthService.login();
    expect(session).not.toBeNull();
    expect(session.token).toBe('valid_oauth_token');
    expect(session.user.email).toBe('user@gmail.com');
    expect(session.user.name).toBe('Real Google User');
  });

  it('silentRefresh removes cached token and acquires new token silently', async () => {
    chrome.identity.getAuthToken.mockImplementation((opts, cb) => cb('refreshed_oauth_token'));

    const mockProfileResponse = {
      sub: 'google_user_999',
      email: 'user@gmail.com',
      name: 'Real Google User',
      picture: 'https://lh3.googleusercontent.com/avatar.jpg',
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockProfileResponse,
    });
    global.fetch = fetchMock;

    const existingSession = {
      token: 'old_expired_token',
      user: { email: 'user@gmail.com', name: 'Real Google User' },
      lastLogin: '7/1/2026, 12:00:00 PM',
    };

    const newSession = await AuthService.silentRefresh(existingSession);
    expect(newSession).not.toBeNull();
    expect(newSession.token).toBe('refreshed_oauth_token');
    expect(chrome.identity.removeCachedAuthToken).toHaveBeenCalledWith(
      { token: 'old_expired_token' },
      expect.any(Function)
    );
  });

  it('logout removes cached token and deletes local storage session', async () => {
    chrome.storage.local.get.mockResolvedValue({
      reply_mate_session: {
        token: 'logout_token',
      },
    });
    chrome.storage.local.remove.mockResolvedValue(true);

    const result = await AuthService.logout();
    expect(result).toBe(true);
    expect(chrome.identity.removeCachedAuthToken).toHaveBeenCalledWith(
      { token: 'logout_token' },
      expect.any(Function)
    );
    expect(chrome.storage.local.remove).toHaveBeenCalledWith('reply_mate_session');
  });
});
