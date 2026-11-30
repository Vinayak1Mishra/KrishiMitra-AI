import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getToken, getUser, removeToken, removeUser } from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => getUser());
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'

  useEffect(() => {
    async function verifyAuth() {
      const token = getToken();
      if (token) {
        try {
          const profile = await api.getProfile();
          setUserState(profile);
        } catch (err) {
          console.warn('Session expired or invalid token:', err);
          api.logout();
          setUserState(null);
        }
      }
      setLoading(false);
    }
    verifyAuth();
  }, []);

  const login = async (credentials) => {
    const res = await api.login(credentials);
    setUserState(res.user);
    setAuthModalOpen(false);
    return res;
  };

  const register = async (userData) => {
    const res = await api.register(userData);
    setUserState(res.user);
    setAuthModalOpen(false);
    return res;
  };

  const logout = () => {
    api.logout();
    setUserState(null);
  };

  const openAuth = (mode = 'login') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const closeAuth = () => {
    setAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        authModalOpen,
        authMode,
        openAuth,
        closeAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
