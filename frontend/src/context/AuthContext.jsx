import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  registerSessionExpiredHandler,
} from '../api/apiClient';
import { loginUser, registerUser } from '../api/authService';
import { getWalletBalance } from '../api/walletService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const isAuthenticated = Boolean(user);

  const refreshWallet = useCallback(async () => {
    const data = await getWalletBalance();
    setUser({
      id: data.userId,
      fullName: data.fullName,
      email: data.email,
    });
    setWalletBalance(Number(data.balance ?? 0));
    return data;
  }, []);

  const logout = useCallback((expired = false) => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
    setWalletBalance(0);
    setSessionExpired(expired);
  }, []);

  // Register global 401/403 handler for expired JWTs
  useEffect(() => {
    registerSessionExpiredHandler(() => {
      logout(true);
    });
  }, [logout]);

  // Restore session on initial page load if a JWT exists
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        if (isMounted) setIsInitializing(false);
        return;
      }

      try {
        const data = await getWalletBalance();
        if (isMounted) {
          setUser({
            id: data.userId,
            fullName: data.fullName,
            email: data.email,
          });
          setWalletBalance(Number(data.balance ?? 0));
          setSessionExpired(false);
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (isMounted) {
          setUser(null);
          setWalletBalance(0);
        }
      } finally {
        if (isMounted) setIsInitializing(false);
      }
    }

    restoreSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = async ({ email, password }) => {
    const authData = await loginUser({ email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, authData.token);
    setSessionExpired(false);
    await refreshWallet();
    return authData;
  };

  const register = async ({ fullName, email, password }) => {
    return registerUser({ fullName, email, password });
  };

  const clearSessionExpired = () => setSessionExpired(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        walletBalance,
        isAuthenticated,
        isInitializing,
        sessionExpired,
        clearSessionExpired,
        login,
        register,
        logout,
        refreshWallet,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
