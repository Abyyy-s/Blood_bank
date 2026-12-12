import React, { useState, useEffect, useCallback } from "react";
import { User, AuthStatus, NormalizedApiError } from "./types";
import { AuthContext, AuthContextType } from "./authContextDef";
import { loginApi, logoutApi, getMeApi, LoginPayload } from "@/api/authApi";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("UNKNOWN");
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Single-flight session rehydration on initial mount
  const recheckSession = useCallback(async () => {
    try {
      const res = await getMeApi();
      if (res.user) {
        setUser(res.user);
        setStatus("AUTHENTICATED");
        setError(null);
      } else {
        setUser(null);
        setStatus("UNAUTHENTICATED");
      }
    } catch {
      // 401 or network error on startup -> unauthenticated state without UI error explosion
      setUser(null);
      setStatus("UNAUTHENTICATED");
    }
  }, []);

  useEffect(() => {
    recheckSession();
  }, [recheckSession]);

  const login = async (credentials: LoginPayload): Promise<User> => {
    setStatus("AUTHENTICATING");
    setError(null);
    try {
      const res = await loginApi(credentials);
      setUser(res.user);
      setStatus("AUTHENTICATED");
      setError(null);
      return res.user;
    } catch (err) {
      setUser(null);
      setStatus("AUTH_ERROR");
      const message =
        err instanceof NormalizedApiError
          ? err.message
          : "Authentication failed. Please verify your credentials.";
      setError(message);
      throw err;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await logoutApi();
    } catch {
      // Even if network failed, clear local session state
    } finally {
      setUser(null);
      setStatus("UNAUTHENTICATED");
      setError(null);
    }
  };

  const value: AuthContextType = {
    status,
    user,
    error,
    login,
    logout,
    recheckSession,
    isAuthenticated: status === "AUTHENTICATED" && user !== null,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
