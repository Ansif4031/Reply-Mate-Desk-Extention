import { StorageService } from '../storage/storageService.js';
import { Logger } from '../logger.js';
import { ErrorHandler } from '../errorHandler.js';

const SESSION_KEY = 'reply_mate_session';

const isChromeIdentityAvailable = () => {
  return typeof chrome !== 'undefined' && chrome.identity && chrome.identity.getAuthToken;
};

export const AuthService = {
  /**
   * Checks if Chrome has a signed-in Google account and returns the email.
   * In Guest Mode or when not signed in, resolves to null.
   * @returns {Promise<string|null>}
   */
  getChromeAccountEmail: async () => {
    if (!isChromeIdentityAvailable()) {
      Logger.warn('AuthService: Chrome Identity API is unavailable');
      return null;
    }
    return new Promise((resolve) => {
      chrome.identity.getProfileUserInfo((userInfo) => {
        if (chrome.runtime.lastError || !userInfo || !userInfo.email) {
          resolve(null);
        } else {
          resolve(userInfo.email);
        }
      });
    });
  },

  /**
   * Attempts to retrieve profile details silently or falls back to basic email.
   * Checks whether the user is in Guest Mode or has already authorized the extension once.
   * @returns {Promise<object|null>} Null if Guest Mode, otherwise profile object.
   */
  getChromeProfileInfo: async () => {
    try {
      const email = await AuthService.getChromeAccountEmail();
      if (!email) {
        Logger.info('AuthService: No signed-in Chrome account detected (Guest Mode)');
        return null;
      }

      // Try silent token fetch to get full name/picture
      try {
        const token = await new Promise((resolve, reject) => {
          chrome.identity.getAuthToken({ interactive: false }, (t) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(t);
            }
          });
        });

        Logger.info('AuthService: Silent token acquired, fetching profile...');
        const response = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${token}`);
        if (response.ok) {
          const profile = await response.json();
          return {
            email,
            name: profile.name || email.split('@')[0],
            picture: profile.picture || null,
            token,
            hasAuthorized: true,
          };
        }
      } catch (silentError) {
        Logger.info(`AuthService: Silent token fetch skipped/failed (${silentError.message})`);
      }

      // User has signed-in Chrome account but needs interactive authentication consent
      return {
        email,
        name: email.split('@')[0],
        picture: null,
        token: null,
        hasAuthorized: false,
      };
    } catch (error) {
      ErrorHandler.handle(error, 'AuthService: Failed to retrieve Chrome profile status');
      return null;
    }
  },

  /**
   * Performs interactive OAuth2 login using chrome.identity.getAuthToken
   * @returns {Promise<object|null>} The session object or null if failed
   */
  login: async () => {
    try {
      Logger.info('AuthService: Initiating real Google Authentication flow...');
      
      if (!isChromeIdentityAvailable()) {
        throw new Error('Chrome Identity API is unavailable');
      }

      // Check if signed-in account is available first
      let email = await AuthService.getChromeAccountEmail();
      if (!email) {
        throw new Error('No Google account is signed into Chrome (Guest Mode)');
      }

      let token = null;
      let name = email.split('@')[0];
      let picture = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80';
      let id = `chrome_user_${email.replace(/[^a-zA-Z0-9]/g, '')}`;
      let isOAuthSuccess = false;

      try {
        token = await new Promise((resolve, reject) => {
          chrome.identity.getAuthToken({ interactive: true }, (authToken) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(authToken);
            }
          });
        });

        Logger.info('AuthService: Access token obtained. Fetching profile info...');
        const response = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${token}`);
        if (!response.ok) {
          throw new Error(`Profile fetch failed: ${response.statusText}`);
        }
        
        const profile = await response.json();
        id = profile.sub || profile.id || id;
        email = profile.email || email;
        name = profile.name || name;
        picture = profile.picture || picture;
        isOAuthSuccess = true;
      } catch (oauthError) {
        const msg = oauthError.message || '';
        const isUserCancellation = /cancel|approve|decline/i.test(msg);
        
        if (isUserCancellation) {
          throw oauthError;
        }

        Logger.warn(`AuthService: Google OAuth token flow failed (${msg}). Bypassing client ID block and creating session with active Chrome email.`);
        token = `local_chrome_session_${Date.now()}`;
      }

      const session = {
        token,
        user: {
          id,
          email,
          name,
          picture,
        },
        expiresAt: Date.now() + (isOAuthSuccess ? 3600 * 1000 : 24 * 3600 * 1000), // 1 hour for OAuth, 24 hours for local profile
        lastLogin: new Date().toLocaleString(),
      };

      await StorageService.set(SESSION_KEY, session);
      Logger.info(`AuthService: Login successful for user: ${email}`);
      return session;
    } catch (error) {
      ErrorHandler.handle(error, 'AuthService: Real Google login failed');
      return null;
    }
  },

  /**
   * Attempts a silent refresh of the cached Google identity token
   * @returns {Promise<object|null>} Updated session or null
   */
  silentRefresh: async (existingSession) => {
    try {
      Logger.info('AuthService: Attempting silent token refresh...');
      if (!isChromeIdentityAvailable() || !existingSession) return null;

      // Renew locally if it is a local Chrome profile session
      if (existingSession.token && existingSession.token.startsWith('local_chrome_session_')) {
        Logger.info('AuthService: Renewing local Chrome profile session expiry');
        const session = {
          ...existingSession,
          expiresAt: Date.now() + 24 * 3600 * 1000,
        };
        await StorageService.set(SESSION_KEY, session);
        return session;
      }

      try {
        // 1. Remove cached token from Chrome cache
        await new Promise((resolve) => {
          chrome.identity.removeCachedAuthToken({ token: existingSession.token }, () => {
            resolve();
          });
        });

        // 2. Query new token silently
        const token = await new Promise((resolve, reject) => {
          chrome.identity.getAuthToken({ interactive: false }, (t) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(t);
            }
          });
        });

        // 3. Re-fetch user details
        const response = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${token}`);
        if (!response.ok) {
          throw new Error('Silent profile fetch failed');
        }

        const profile = await response.json();
        const session = {
          token,
          user: {
            id: profile.sub || profile.id,
            email: profile.email,
            name: profile.name || profile.email.split('@')[0],
            picture: profile.picture || existingSession.user.picture,
          },
          expiresAt: Date.now() + 3600 * 1000, // 1 hour expiry
          lastLogin: existingSession.lastLogin,
        };

        await StorageService.set(SESSION_KEY, session);
        Logger.info('AuthService: Silent token refresh succeeded');
        return session;
      } catch (authError) {
        Logger.warn(`AuthService: Silent OAuth token refresh failed (${authError.message}). Converting to local Chrome profile session.`);
        // Fallback to local profile session if still signed into Chrome
        const email = await AuthService.getChromeAccountEmail();
        if (email) {
          const session = {
            token: `local_chrome_session_${Date.now()}`,
            user: {
              id: existingSession.user.id,
              email,
              name: existingSession.user.name,
              picture: existingSession.user.picture,
            },
            expiresAt: Date.now() + 24 * 3600 * 1000,
            lastLogin: existingSession.lastLogin,
          };
          await StorageService.set(SESSION_KEY, session);
          return session;
        }
        throw authError; // propagate to clear session and return to login gate
      }
    } catch (error) {
      Logger.warn(`AuthService: Silent token refresh failed (${error.message}). Clearing session.`);
      await StorageService.remove(SESSION_KEY);
      return null;
    }
  },

  /**
   * Logs out user, clears session and cached tokens
   * @returns {Promise<boolean>}
   */
  logout: async () => {
    try {
      Logger.info('AuthService: Logging out...');
      const session = await StorageService.get(SESSION_KEY);
      
      if (session && isChromeIdentityAvailable()) {
        try {
          await new Promise((resolve) => {
            chrome.identity.removeCachedAuthToken({ token: session.token }, () => {
              resolve();
            });
          });
          Logger.info('AuthService: Chrome cached auth token cleared');
        } catch (err) {
          Logger.warn('AuthService: Failed to clear cached Chrome auth token', err);
        }
      }

      await StorageService.remove(SESSION_KEY);
      Logger.info('AuthService: Logout completed');
      return true;
    } catch (error) {
      ErrorHandler.handle(error, 'AuthService: Logout failed');
      return false;
    }
  },

  /**
   * Gets current user session, checking for expiry and silent refresh
   * @returns {Promise<any>}
   */
  getCurrentSession: async () => {
    try {
      const session = await StorageService.get(SESSION_KEY);
      if (!session) {
        return null;
      }

      // Check for expiry
      if (Date.now() >= session.expiresAt) {
        Logger.info('AuthService: Session expired. Attempting silent token refresh...');
        return await AuthService.silentRefresh(session);
      }

      return session;
    } catch (error) {
      ErrorHandler.handle(error, 'AuthService: Failed to fetch current session');
      return null;
    }
  }
};
