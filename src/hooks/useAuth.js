import { useAuthContext } from '../context/AuthContext.jsx';

export const useAuth = () => {
  const auth = useAuthContext();
  return {
    session: auth.session,
    user: auth.user,
    isAuthenticated: auth.isAuthenticated,
    isLoading: auth.isLoading,
    error: auth.error,
    login: auth.login,
    logout: auth.logout,
    setError: auth.setError,
    chromeProfile: auth.chromeProfile,
    isGuestMode: auth.isGuestMode,
    checkChromeProfile: auth.checkChromeProfile
  };
};
