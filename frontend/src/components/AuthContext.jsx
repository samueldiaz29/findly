import { useMemo, useState, useCallback } from "react";
import { AuthContext } from "./authContextObject";
import {
  clearStoredSession,
  getStoredSession,
  loginRequest,
  registerRequest,
  saveStoredSession,
} from "../services/authService";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getStoredSession());
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const token = session?.token ?? null;
  const user = session?.usuario ?? null;
  const roles = useMemo(() => {
    if (Array.isArray(user?.roles) && user.roles.length > 0) {
      return user.roles;
    }
    return [];
  }, [user]);

  const isAuthenticated = Boolean(token && user);

  const hasRole = useCallback(
    (roleName) => {
      if (!roleName) return true;
      return roles.some((r) => r.toLowerCase() === roleName.toLowerCase());
    },
    [roles]
  );

  const isAdmin = useMemo(() => hasRole("Admin"), [hasRole]);
  const isCliente = useMemo(() => hasRole("Cliente"), [hasRole]);
  const activeMode = !isAuthenticated ? "Invitado" : isAdmin ? "Admin" : "Cliente";

  const login = useCallback(async ({ correo, password, remember = true }) => {
    setLoading(true);
    setError(null);
    try {
      const authData = await loginRequest({ correo, password });
      saveStoredSession(authData, remember);
      setSession(authData);
      setIsGuest(false);
      return { ok: true, data: authData };
    } catch (err) {
      const message = err.message || "No se pudo iniciar sesión.";
      setError(message);
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(
    async ({ nombreCompleto, correo, password, remember = true }) => {
      setLoading(true);
      setError(null);
      try {
        const authData = await registerRequest({
          nombreCompleto,
          correo,
          password,
        });
        saveStoredSession(authData, remember);
        setSession(authData);
        setIsGuest(false);
        return { ok: true, data: authData };
      } catch (err) {
        const message = err.message || "No se pudo completar el registro.";
        setError(message);
        return { ok: false, message };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const enterAsGuest = useCallback(() => {
    clearStoredSession();
    setSession(null);
    setError(null);
    setIsGuest(true);
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
    setIsGuest(false);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      token,
      user,
      roles,
      activeMode,
      isAuthenticated,
      isGuest,
      isAdmin,
      isCliente,
      loading,
      error,
      hasRole,
      login,
      register,
      enterAsGuest,
      logout,
      clearError,
    }),
    [
      session,
      token,
      user,
      roles,
      activeMode,
      isAuthenticated,
      isGuest,
      isAdmin,
      isCliente,
      loading,
      error,
      hasRole,
      login,
      register,
      enterAsGuest,
      logout,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}