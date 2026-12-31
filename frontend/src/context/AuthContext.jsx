import { useState, useEffect, useCallback, useMemo } from "react";
import { TOKEN_KEY } from "../services/api";
import { authService } from "../services/authService";
import { AuthContext } from "./auth-context";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    const controller = new AbortController();

    const loadSession = async () => {
      try {
        const data = await authService.getMe({ signal: controller.signal });
        if (
          controller.signal.aborted ||
          localStorage.getItem(TOKEN_KEY) !== token
        ) {
          return;
        }
        setUser(data.user || null);
      } catch (error) {
        if (
          error.name === "AbortError" ||
          controller.signal.aborted ||
          localStorage.getItem(TOKEN_KEY) !== token
        ) {
          return;
        }

        if (error.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
        } else {
          console.error("Error al comprobar la sesión:", error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadSession();
    return () => controller.abort();
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (formData) => {
    const data = await authService.register(formData);
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const updateUserState = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === "admin",
      login,
      register,
      logout,
      updateUserState,
    }),
    [user, loading, login, register, logout, updateUserState]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};