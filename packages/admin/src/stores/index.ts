/**
 * Admin authentication store (Zustand)
 *
 * Provides state management for:
 * - Admin authentication
 * - Impersonation
 * - API client with auth headers
 */

import { create } from 'zustand';
import axios, { type AxiosInstance } from 'axios';
import type { AdminUser, User, Organization, ImpersonationState } from '../types.js';

/**
 * Configuration for admin auth store
 */
export interface AdminAuthStoreConfig {
  /** Base API path (default: "/api/admin") */
  apiBasePath?: string;

  /** LocalStorage key for admin token (default: "admin_token") */
  storageKey?: string;

  /** Login redirect path (default: "/admin/login") */
  loginPath?: string;

  /** Dashboard path after login (default: "/admin") */
  dashboardPath?: string;
}

/**
 * Admin auth store state
 */
export interface AdminAuthState {
  /** Current admin user */
  user: AdminUser | null;

  /** Admin JWT token */
  token: string | null;

  /** Impersonation state */
  impersonating: ImpersonationState;

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Login with Google OAuth */
  loginWithGoogle: () => Promise<void>;

  /** Handle OAuth callback */
  handleOAuthCallback: (token: string) => Promise<void>;

  /** Logout */
  logout: () => void;

  /** Fetch current user */
  fetchCurrentUser: () => Promise<void>;

  /** Start impersonating a user */
  startImpersonation: (
    userId: string,
    organizationId: string
  ) => Promise<string>;

  /** End impersonation session */
  endImpersonation: () => void;

  /** Check if authenticated */
  isAuthenticated: () => boolean;
}

/**
 * Create admin auth store with configuration
 */
export function createAdminAuthStore(config: AdminAuthStoreConfig = {}) {
  const {
    apiBasePath = '/api/admin',
    storageKey = 'admin_token',
    loginPath = '/admin/login',
    dashboardPath = '/admin',
  } = config;

  // Create axios instance for admin API
  const adminApi = axios.create({
    baseURL: apiBasePath,
  });

  // Add auth interceptor
  adminApi.interceptors.request.use((config) => {
    const token = localStorage.getItem(storageKey);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  // Response interceptor added after store creation
  let clearAuthState: (() => void) | null = null;

  adminApi.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401 || error.response?.status === 403) {
        // Clear auth state
        localStorage.removeItem(storageKey);
        if (clearAuthState) {
          clearAuthState();
        }
        // Redirect to login
        if (typeof window !== 'undefined' && !window.location.pathname.includes(loginPath)) {
          window.location.href = loginPath;
        }
      }
      return Promise.reject(error);
    }
  );

  const useAdminAuthStore = create<AdminAuthState>((set, get) => {
    // Set up the clear function for the interceptor
    clearAuthState = () => set({
      user: null,
      token: null,
      error: 'Session expired',
    });

    return {
      user: null,
      token: localStorage.getItem(storageKey),
      impersonating: { active: false },
      loading: false,
      error: null,

      loginWithGoogle: async () => {
        try {
          set({ loading: true, error: null });
          const response = await adminApi.get('/auth/google');
          window.location.href = response.data.url;
        } catch (error) {
          set({
            loading: false,
            error: error instanceof Error ? error.message : 'Failed to initiate login',
          });
        }
      },

      handleOAuthCallback: async (token: string) => {
        try {
          set({ loading: true, error: null });
          localStorage.setItem(storageKey, token);
          set({ token });

          // Fetch user info
          const response = await adminApi.get('/auth/me');
          set({
            user: response.data.user,
            loading: false,
          });

          // Redirect to dashboard
          window.location.href = dashboardPath;
        } catch (error) {
          localStorage.removeItem(storageKey);
          set({
            token: null,
            user: null,
            loading: false,
            error: error instanceof Error ? error.message : 'Authentication failed',
          });
        }
      },

      logout: () => {
        localStorage.removeItem(storageKey);
        set({
          user: null,
          token: null,
          impersonating: { active: false },
          error: null,
        });
        window.location.href = loginPath;
      },

      fetchCurrentUser: async () => {
        const token = get().token;
        if (!token) {
          set({ user: null });
          return;
        }

        try {
          set({ loading: true });
          const response = await adminApi.get('/auth/me');
          set({
            user: response.data.user,
            loading: false,
          });
        } catch (error) {
          set({
            user: null,
            loading: false,
            error: error instanceof Error ? error.message : 'Failed to fetch user',
          });
        }
      },

      startImpersonation: async (userId: string, organizationId: string) => {
        try {
          const response = await adminApi.post('/auth/impersonate', {
            userId,
            organizationId,
          });

          const { token: impersonationToken, user, organization } = response.data;

          // Store original admin token
          const originalAdminToken = get().token;

          set({
            impersonating: {
              active: true,
              originalAdminToken: originalAdminToken || undefined,
              targetUser: user as User,
              targetOrganization: organization as Organization,
              startedAt: new Date().toISOString(),
            },
          });

          return impersonationToken;
        } catch (error) {
          throw new Error(
            error instanceof Error ? error.message : 'Failed to start impersonation'
          );
        }
      },

      endImpersonation: () => {
        const { originalAdminToken } = get().impersonating;

        if (originalAdminToken) {
          localStorage.setItem(storageKey, originalAdminToken);
          set({ token: originalAdminToken });
        }

        set({
          impersonating: { active: false },
        });

        // Reload to clear any app state
        window.location.href = dashboardPath;
      },

      isAuthenticated: () => {
        return !!get().token && !!get().user;
      },
    };
  });

  return { useAdminAuthStore, adminApi };
}

/**
 * Default admin auth store (use createAdminAuthStore for custom config)
 */
export const { useAdminAuthStore: defaultAdminAuthStore, adminApi: defaultAdminApi } =
  createAdminAuthStore();
