/**
 * Zustand auth store for SpawnCamp frontend applications
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types.js';

const TOKEN_KEY = 'auth_token';

export interface AuthAPI {
  login: (email: string, password: string) => Promise<{ token: string; user: User }>;
  register: (
    email: string,
    password: string,
    name: string,
    organizationName?: string
  ) => Promise<{ token: string; user: User }>;
  getCurrentUser: () => Promise<User>;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    name: string,
    organizationName?: string
  ) => Promise<void>;
  logout: () => void;
  fetchCurrentUser: () => Promise<void>;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  clearError: () => void;
}

let authAPI: AuthAPI | null = null;

/**
 * Set the auth API implementation
 * Must be called before using the store
 */
export function setAuthAPI(api: AuthAPI): void {
  authAPI = api;
}

/**
 * Get the current auth token from storage
 */
export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Set the auth token in storage
 */
export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,

      login: async (email: string, password: string) => {
        if (!authAPI) {
          throw new Error('Auth API not configured. Call setAuthAPI() first.');
        }

        try {
          set({ isLoading: true, error: null });
          const data = await authAPI.login(email, password);
          setStoredToken(data.token);
          set({
            user: data.user,
            token: data.token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error: any) {
          set({
            error: error.response?.data?.error || error.message || 'Login failed',
            isLoading: false,
          });
          throw error;
        }
      },

      register: async (
        email: string,
        password: string,
        name: string,
        organizationName?: string
      ) => {
        if (!authAPI) {
          throw new Error('Auth API not configured. Call setAuthAPI() first.');
        }

        try {
          set({ isLoading: true, error: null });
          const data = await authAPI.register(email, password, name, organizationName);
          setStoredToken(data.token);
          set({
            user: data.user,
            token: data.token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error: any) {
          set({
            error: error.response?.data?.error || error.message || 'Registration failed',
            isLoading: false,
          });
          throw error;
        }
      },

      logout: () => {
        setStoredToken(null);
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      },

      fetchCurrentUser: async () => {
        if (!authAPI) {
          throw new Error('Auth API not configured. Call setAuthAPI() first.');
        }

        const token = get().token || getStoredToken();
        if (!token) {
          set({ isAuthenticated: false, isLoading: false });
          return;
        }

        try {
          set({ isLoading: true });
          const user = await authAPI.getCurrentUser();
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          setStoredToken(null);
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      },

      setUser: (user: User | null) => set({ user, isAuthenticated: !!user }),
      setToken: (token: string | null) => {
        setStoredToken(token);
        set({ token, isAuthenticated: !!token });
      },
      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
      }),
    }
  )
);
