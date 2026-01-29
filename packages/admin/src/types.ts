/**
 * Core types for the admin dashboard system
 */

import type { ReactNode, ComponentType } from 'react';

/**
 * Admin user interface
 */
export interface AdminUser {
  id: string;
  email: string;
  name: string;
  is_superadmin: boolean;
  profile_picture?: string;
  created_at?: string;
}

/**
 * Regular user interface (for user management)
 */
export interface User {
  id: string;
  email: string;
  name: string;
  role?: string;
  organization_id?: string;
  organization_name?: string;
  is_superadmin?: boolean;
  profile_picture?: string;
  auth_provider?: 'local' | 'google';
  created_at: string;
  updated_at?: string;
  last_login_at?: string;
}

/**
 * Organization interface
 */
export interface Organization {
  id: string;
  name: string;
  slug?: string;
  plan?: string;
  created_at: string;
  updated_at?: string;
}

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  admin_user_id: string;
  admin_user_name?: string;
  admin_user_email?: string;
  action: string;
  target_type?: string;
  target_id?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
  created_at: string;
}

/**
 * Navigation item for admin sidebar
 */
export interface NavItem {
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string | number;
  children?: NavItem[];
}

/**
 * KPI stat for dashboard
 */
export interface KpiStat {
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: ComponentType<{ className?: string }>;
  color?: 'default' | 'success' | 'warning' | 'danger';
}

/**
 * Alert for dashboard
 */
export interface DashboardAlert {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  dismissible?: boolean;
}

/**
 * Configuration for the admin system
 */
export interface AdminConfig {
  /** Application name (e.g., "Chatter", "Studio") */
  appName: string;

  /** Admin panel title (e.g., "Chatter Admin") */
  appTitle: string;

  /** Logo component or URL */
  logo?: ReactNode | string;

  /** Base API path (default: "/api/admin") */
  apiBasePath?: string;

  /** LocalStorage key for admin token (default: "admin_token") */
  storageKey?: string;

  /** Login redirect path (default: "/admin/login") */
  loginPath?: string;

  /** Dashboard path after login (default: "/admin") */
  dashboardPath?: string;

  /** Google Workspace domain for admin access (optional) */
  googleWorkspaceDomain?: string;

  /** Rate limit per minute (default: 100) */
  rateLimitPerMin?: number;

  /** Custom navigation items (merged with defaults) */
  customNavItems?: NavItem[];

  /** Custom routes/pages */
  customRoutes?: Array<{
    path: string;
    component: ComponentType;
    label?: string;
  }>;

  /** Function to fetch custom KPI stats */
  fetchCustomStats?: () => Promise<KpiStat[]>;

  /** Function to fetch custom alerts */
  fetchCustomAlerts?: () => Promise<DashboardAlert[]>;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * API error response
 */
export interface ApiError {
  error: string;
  message?: string;
  details?: Record<string, unknown>;
}

/**
 * Impersonation state
 */
export interface ImpersonationState {
  active: boolean;
  originalAdminToken?: string;
  targetUser?: User;
  targetOrganization?: Organization;
  startedAt?: string;
}
