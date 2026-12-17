import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, session } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => !!session.token());
  const [authMode, setAuthMode] = useState(null); // null | 'login' | 'register'

  useEffect(() => {
    if (!session.token()) return;
    api.getProfile()
      .then(setUser)
      // Sign out only when the server rejects the token, not when the network is down
      .catch((err) => { if (err.status === 401) session.clear(); })
      .finally(() => setChecking(false));
  }, []);

  const value = useMemo(() => {
    const start = (res) => {
      session.save(res.access_token);
      setUser(res.user);
      setAuthMode(null);
    };
    return {
      user, checking, authMode,
      openAuth: setAuthMode,
      closeAuth: () => setAuthMode(null),
      login: async (data) => start(await api.login(data)),
      register: async (data) => start(await api.register(data)),
      loginDemo: async () => start(await api.loginDemo()),
      logout: () => { session.clear(); setUser(null); },
      refresh: async () => setUser(await api.getProfile()),
    };
  }, [user, checking, authMode]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
