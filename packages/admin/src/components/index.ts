/**
 * Admin dashboard React components
 *
 * @example
 * ```tsx
 * import { AdminLayout, AdminLogin, UsersList } from '@spawncamp/admin/components';
 * ```
 */

export { AdminLayout, type AdminLayoutProps } from './AdminLayout.js';
export { AdminLogin, type AdminLoginProps } from './AdminLogin.js';
export { UsersList, type UsersListProps } from './UsersList.js';

// Re-export types for convenience
export type {
  AdminConfig,
  NavItem,
  AdminUser,
  User,
  Organization,
  AuditLogEntry,
  KpiStat,
  DashboardAlert,
  PaginatedResponse,
  ImpersonationState,
} from '../types.js';
