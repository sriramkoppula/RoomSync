import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { setUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const fetchProfile = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await authService.me();
      const profile = data?.user || data;
      setUser(profile);
      setAuthError('');
      return profile;
    } catch (error) {
      if (error.statusCode === 401) {
        clearSession();
      } else {
        setAuthError(error.formattedMessage || 'Could not load user profile.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const login = useCallback(async (credentials) => {
    setAuthError('');
    const data = await authService.login(credentials);
    const jwt = data?.token || data?.accessToken || data?.jwt;
    const profile = data?.user || data?.profile || null;

    if (!jwt) {
      throw new Error('Authentication response did not include a JWT token.');
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
    setToken(jwt);

    if (profile) {
      setUser(profile);
    } else {
      await fetchProfile();
    }

    return data;
  }, [fetchProfile]);

  const register = useCallback(async (payload) => {
    setAuthError('');
    const data = await authService.register(payload);
    const jwt = data?.token || data?.accessToken || data?.jwt;
    const profile = data?.user || data?.profile || null;

    if (jwt) {
      localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
      setToken(jwt);
      if (profile) {
        setUser(profile);
      } else {
        await fetchProfile();
      }
    }

    return data;
  }, [fetchProfile]);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        await authService.logout();
      }
    } catch {
      // Proceed with local session cleanup even if backend logout fails
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token),
      loading,
      authError,
      login,
      register,
      logout,
      refreshProfile: fetchProfile,
    }),
    [user, token, loading, authError, login, register, logout, fetchProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
