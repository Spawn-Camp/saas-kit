/**
 * @spawncamp/admin - Reusable admin dashboard system
 *
 * A complete admin dashboard with:
 * - Google OAuth authentication
 * - User management with impersonation
 * - Audit logging
 * - Rate limiting
 * - React components (sidebar, user list, etc.)
 * - Express API routes
 *
 * @example Backend setup
 * ```typescript
 * import express from 'express';
 * import { createAdminApiRouter } from '@spawncamp/admin/api';
 *
 * const app = express();
 *
 * const adminRouter = createAdminApiRouter({
 *   adminJwtSecret: process.env.ADMIN_JWT_SECRET,
 *   appJwtSecret: process.env.JWT_SECRET,
 *   query: (sql, params) => db.query(sql, params),
 *   googleClientId: process.env.GOOGLE_CLIENT_ID,
 *   googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
 *   googleRedirectUri: 'https://yoursite.com/api/admin/auth/google/callback',
 *   frontendUrl: 'https://yoursite.com',
 * });
 *
 * app.use('/api/admin', adminRouter);
 * ```
 *
 * @example Frontend setup
 * ```tsx
 * import { AdminLayout, AdminLogin, UsersList } from '@spawncamp/admin/components';
 * import { createAdminAuthStore } from '@spawncamp/admin/stores';
 *
 * const { useAdminAuthStore, adminApi } = createAdminAuthStore({
 *   apiBasePath: '/api/admin',
 *   storageKey: 'admin_token',
 *   loginPath: '/admin/login',
 *   dashboardPath: '/admin',
 * });
 *
 * function AdminApp() {
 *   const { user, loginWithGoogle, logout, impersonating, endImpersonation } = useAdminAuthStore();
 *
 *   if (!user) {
 *     return <AdminLogin config={config} onLogin={loginWithGoogle} />;
 *   }
 *
 *   return (
 *     <AdminLayout
 *       config={config}
 *       navItems={navItems}
 *       user={user}
 *       impersonating={impersonating}
 *       onLogout={logout}
 *       onEndImpersonation={endImpersonation}
 *     >
 *       <Routes>
 *         <Route path="/users" element={<UsersList fetchUsers={fetchUsers} />} />
 *       </Routes>
 *     </AdminLayout>
 *   );
 * }
 * ```
 */

// Types
export type {
  AdminUser,
  User,
  Organization,
  AuditLogEntry,
  NavItem,
  KpiStat,
  DashboardAlert,
  AdminConfig,
  PaginationParams,
  PaginatedResponse,
  ApiError,
  ImpersonationState,
} from './types.js';
