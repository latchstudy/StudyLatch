/* eslint-disable react/only-export-components */
import React, { createContext, useCallback, useEffect, useState } from 'react';
import type { UserRole, User } from '../types';
import { API_BASE_URL } from '../siteConfig';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  acceptUser: (user: User) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => { throw new Error('Authentication is not ready.'); },
  acceptUser: () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/auth/me`, { credentials: 'include' })
      .then(async (response) => response.ok ? (await response.json()).user as User : null)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new Error('Cannot reach the server. Make sure the API is running.');
    }
    let result: { user?: User; error?: string } = {};
    try { result = await response.json(); } catch { /* non-JSON response */ }
    if (!response.ok) {
      if (response.status === 404) throw new Error('The sign-in API route was not found on this website. Connect this site to the Study Latch API and try again.');
      throw new Error(result.error || (response.status >= 500 ? 'The server is not responding. Make sure the API is running.' : 'Unable to sign in.'));
    }
    if (!result.user) throw new Error('Unexpected response from the server.');
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
  }, []);

  const acceptUser = useCallback((authenticatedUser: User) => setUser(authenticatedUser), []);

  return <AuthContext.Provider value={{ user, role: user?.role || null, isAuthenticated: !!user, isLoading, login, acceptUser, logout }}>{children}</AuthContext.Provider>;
};
