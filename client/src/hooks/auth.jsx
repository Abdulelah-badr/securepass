// Current-user state. The session itself is an HttpOnly cookie that JavaScript
// can't read; this context only mirrors who is signed in.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.me()
      .then((d) => { if (!cancelled) setUser(d.user); })
      .catch(() => { if (!cancelled) setUser(null); })
      .finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email, password) => setUser((await api.login({ email, password })).user), []);
  const register = useCallback(async (body) => setUser((await api.register(body)).user), []);
  const logout = useCallback(async () => {
    try { await api.logout(); } finally { setUser(null); }
  }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout, setUser }), [user, ready, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
