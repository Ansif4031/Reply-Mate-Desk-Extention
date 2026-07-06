import React, { createContext, useState, useEffect, useContext } from 'react';
import { AuthService } from '../services/auth/authService.js';
import { Logger } from '../services/logger.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [chromeProfile, setChromeProfile] = useState(null);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Checks the Chrome identity profile and signs in silently or shows Continue As/Guest views
  const checkChromeProfile = async () => {
    setIsLoading(true);
    setError(null);
    try {
      Logger.info('AuthContext: Restoring session or checking Chrome Identity...');
      
      // 1. Check if we already have an active authenticated session
      const currentSession = await AuthService.getCurrentSession();
      if (currentSession) {
        setSession(currentSession);
        setChromeProfile(null);
        setIsGuestMode(false);
        Logger.info('AuthContext: Active session restored', currentSession.user.email);
        setIsLoading(false);
        return;
      }

      // 2. No session in storage. Query Chrome identity profile info.
      const profileInfo = await AuthService.getChromeProfileInfo();
      if (!profileInfo) {
        // No Chrome account signed in (Guest Mode)
        setIsGuestMode(true);
        setChromeProfile(null);
        setSession(null);
        Logger.info('AuthContext: Guest Mode active (No Chrome account found)');
      } else {
        // Chrome account found, show Continue As panel
        setIsGuestMode(false);
        setChromeProfile(profileInfo);
        setSession(null);
        Logger.info(`AuthContext: Chrome profile detected: ${profileInfo.email}`);
      }
    } catch (err) {
      Logger.error('AuthContext: Error checking Chrome Profile info', err);
      setError('An error occurred while verifying your Google profile status.');
    } finally {
      setIsLoading(false);
    }
  };

  // Run initial check on mount
  useEffect(() => {
    checkChromeProfile();
  }, []);

  const login = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const newSession = await AuthService.login();
      if (newSession) {
        setSession(newSession);
        setChromeProfile(null);
        setIsGuestMode(false);
        return newSession;
      } else {
        setError('Google sign-in was cancelled or failed. Please try again.');
        return null;
      }
    } catch (err) {
      Logger.error('AuthContext: Interactive login error', err);
      setError(err.message || 'An error occurred during authentication');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await AuthService.logout();
      setSession(null);
      // Re-evaluate Chrome profile status to show Guest Mode or Continue As after logout
      const profileInfo = await AuthService.getChromeProfileInfo();
      if (!profileInfo) {
        setIsGuestMode(true);
        setChromeProfile(null);
      } else {
        setIsGuestMode(false);
        setChromeProfile(profileInfo);
      }
    } catch (err) {
      Logger.error('AuthContext: Logout error', err);
      setError('An error occurred during logout');
    } finally {
      setIsLoading(false);
    }
  };

  const value = {
    session,
    user: session?.user || null,
    isAuthenticated: !!session,
    chromeProfile,
    isGuestMode,
    isLoading,
    error,
    login,
    logout,
    checkChromeProfile,
    setError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};
