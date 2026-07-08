import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import api from "../api";

const AuthContext = createContext(null);
const USER_KEY = "koorakotta_user";

export function AuthProvider({ children }) {
  // Seed from localStorage only for instant UI on refresh (avatar/name
  // flashing in before the network round-trip resolves). This is NOT the
  // source of truth for authentication — the httpOnly "token" cookie set by
  // the backend is, and every session is re-validated against /auth/me below.
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistUser = (nextUser) => {
    setUser(nextUser);
    try {
      if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      else localStorage.removeItem(USER_KEY);
    } catch {
      /* localStorage unavailable (private mode, etc.) — safe to ignore */
    }
  };

  // Re-validate the session on load. The browser automatically attaches the
  // httpOnly auth cookie to this request, so no token handling is needed here.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get("/auth/me");
        if (!cancelled) persistUser(data.user);
      } catch {
        if (!cancelled) persistUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    persistUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    persistUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* clear client-side state regardless of network failure */
    }
    persistUser(null);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(next));
      } catch {
        /* ignore write failures */
      }
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
