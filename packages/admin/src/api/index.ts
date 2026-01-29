/**
 * Express API routes for admin dashboard
 *
 * Provides generic routes for:
 * - Admin authentication (Google OAuth)
 * - User management (CRUD)
 * - Audit log viewing
 * - System health checks
 */

import { Router, type Request, type Response, type RequestHandler } from 'express';
import type { AdminMiddlewareConfig } from '../middleware/index.js';
import { createAdminMiddleware } from '../middleware/index.js';

/**
 * Configuration for admin API routes
 */
export interface AdminApiConfig extends AdminMiddlewareConfig {
  /** Google OAuth client ID */
  googleClientId: string;

  /** Google OAuth client secret */
  googleClientSecret: string;

  /** Google OAuth redirect URI */
  googleRedirectUri: string;

  /** Frontend URL for redirects */
  frontendUrl: string;

  /** Organizations table name (default: 'organizations') */
  organizationsTable?: string;
}

/**
 * Create admin API router with all routes
 */
export function createAdminApiRouter(config: AdminApiConfig): Router {
  const router = Router();
  const {
    query,
    googleClientId,
    googleClientSecret,
    googleRedirectUri,
    frontendUrl,
    usersTable = 'users',
    organizationsTable = 'organizations',
    auditLogTable = 'audit_log',
  } = config;

  const middleware = createAdminMiddleware(config);
  const {
    generateAdminToken,
    generateImpersonationToken,
    authenticateAdminToken,
    logAdminAction,
    auditLog,
    rateLimit,
    verifyGoogleWorkspaceDomain,
  } = middleware;

  // OAuth state storage (in-memory, should use Redis in production)
  const oauthStates = new Map<string, { createdAt: number }>();

  // Clean up old OAuth states
  setInterval(() => {
    const now = Date.now();
    for (const [state, data] of oauthStates.entries()) {
      if (now - data.createdAt > 10 * 60 * 1000) {
        oauthStates.delete(state);
      }
    }
  }, 5 * 60 * 1000);

  // ===================
  // AUTH ROUTES
  // ===================

  // GET /auth/google - Initiate Google OAuth
  router.get('/auth/google', (_req: Request, res: Response) => {
    const state = Math.random().toString(36).substring(2, 15);
    oauthStates.set(state, { createdAt: Date.now() });

    const params = new URLSearchParams({
      client_id: googleClientId,
      redirect_uri: googleRedirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      access_type: 'offline',
      prompt: 'select_account',
    });

    res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` });
  });

  // GET /auth/google/callback - Handle OAuth callback
  router.get('/auth/google/callback', async (req: Request, res: Response) => {
    try {
      const { code, state } = req.query;

      if (!code || !state || !oauthStates.has(state as string)) {
        return res.redirect(`${frontendUrl}/admin/login?error=invalid_state`);
      }

      oauthStates.delete(state as string);

      // Exchange code for tokens
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: googleClientId,
          client_secret: googleClientSecret,
          code: code as string,
          grant_type: 'authorization_code',
          redirect_uri: googleRedirectUri,
        }),
      });

      const tokens = await tokenResponse.json();
      if (!tokens.access_token) {
        return res.redirect(`${frontendUrl}/admin/login?error=token_exchange_failed`);
      }

      // Get user info
      const userInfoResponse = await fetch(
        'https://www.googleapis.com/oauth2/v2/userinfo',
        { headers: { Authorization: `Bearer ${tokens.access_token}` } }
      );
      const userInfo = await userInfoResponse.json();

      // Verify domain if configured
      if (!verifyGoogleWorkspaceDomain(userInfo.email)) {
        return res.redirect(`${frontendUrl}/admin/login?error=invalid_domain`);
      }

      // Find or create user
      let userResult = await query(
        `SELECT * FROM ${usersTable} WHERE email = $1`,
        [userInfo.email]
      );

      if (userResult.rows.length === 0) {
        // User doesn't exist - check if they should be auto-created as admin
        return res.redirect(`${frontendUrl}/admin/login?error=not_authorized`);
      }

      const user = userResult.rows[0];
      if (!user.is_superadmin) {
        return res.redirect(`${frontendUrl}/admin/login?error=not_superadmin`);
      }

      // Generate admin token
      const adminToken = generateAdminToken(user.id as string);

      // Log the login
      await logAdminAction(
        user.id as string,
        'admin_login',
        'user',
        user.id as string,
        { email: userInfo.email },
        req.ip
      );

      res.redirect(`${frontendUrl}/admin/auth/callback?token=${adminToken}`);
    } catch (error) {
      console.error('Admin OAuth error:', error);
      res.redirect(`${frontendUrl}/admin/login?error=oauth_failed`);
    }
  });

  // GET /auth/me - Get current admin user
  router.get('/auth/me', authenticateAdminToken, (req: Request, res: Response) => {
    res.json({ user: req.adminUser });
  });

  // POST /auth/impersonate - Start impersonation session
  router.post(
    '/auth/impersonate',
    authenticateAdminToken,
    auditLog('impersonate_user', 'user'),
    async (req: Request, res: Response) => {
      try {
        const { userId, organizationId } = req.body;

        if (!userId || !organizationId) {
          return res.status(400).json({ error: 'userId and organizationId required' });
        }

        // Get user
        const userResult = await query(
          `SELECT * FROM ${usersTable} WHERE id = $1`,
          [userId]
        );

        if (userResult.rows.length === 0) {
          return res.status(404).json({ error: 'User not found' });
        }

        // Get organization
        const orgResult = await query(
          `SELECT * FROM ${organizationsTable} WHERE id = $1`,
          [organizationId]
        );

        if (orgResult.rows.length === 0) {
          return res.status(404).json({ error: 'Organization not found' });
        }

        const user = userResult.rows[0];
        const organization = orgResult.rows[0];

        // Generate impersonation token
        const token = generateImpersonationToken(
          userId,
          organizationId,
          req.adminUser!.id
        );

        res.json({
          token,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
          },
          organization: {
            id: organization.id,
            name: organization.name,
          },
        });
      } catch (error) {
        console.error('Impersonation error:', error);
        res.status(500).json({ error: 'Failed to start impersonation' });
      }
    }
  );

  // ===================
  // USER MANAGEMENT ROUTES
  // ===================

  // GET /users - List users with pagination
  router.get(
    '/users',
    authenticateAdminToken,
    rateLimit,
    async (req: Request, res: Response) => {
      try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
        const offset = (page - 1) * limit;
        const search = req.query.search as string;
        const sortBy = (req.query.sortBy as string) || 'created_at';
        const sortOrder = (req.query.sortOrder as string) === 'asc' ? 'ASC' : 'DESC';

        let whereClause = '';
        const params: unknown[] = [];

        if (search) {
          whereClause = `WHERE u.name ILIKE $1 OR u.email ILIKE $1`;
          params.push(`%${search}%`);
        }

        const countResult = await query(
          `SELECT COUNT(*) FROM ${usersTable} u ${whereClause}`,
          params
        );
        const total = parseInt(countResult.rows[0].count as string);

        const usersResult = await query(
          `SELECT u.id, u.email, u.name, u.role, u.is_superadmin,
                  u.organization_id, o.name as organization_name,
                  u.created_at, u.updated_at, u.last_login_at
           FROM ${usersTable} u
           LEFT JOIN ${organizationsTable} o ON u.organization_id = o.id
           ${whereClause}
           ORDER BY u.${sortBy} ${sortOrder}
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        );

        res.json({
          data: usersResult.rows,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        });
      } catch (error) {
        console.error('List users error:', error);
        res.status(500).json({ error: 'Failed to list users' });
      }
    }
  );

  // GET /users/:id - Get user detail
  router.get(
    '/users/:id',
    authenticateAdminToken,
    async (req: Request, res: Response) => {
      try {
        const { id } = req.params;

        const userResult = await query(
          `SELECT u.*, o.name as organization_name
           FROM ${usersTable} u
           LEFT JOIN ${organizationsTable} o ON u.organization_id = o.id
           WHERE u.id = $1`,
          [id]
        );

        if (userResult.rows.length === 0) {
          return res.status(404).json({ error: 'User not found' });
        }

        res.json({ user: userResult.rows[0] });
      } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user' });
      }
    }
  );

  // PATCH /users/:id - Update user
  router.patch(
    '/users/:id',
    authenticateAdminToken,
    auditLog('update_user', 'user'),
    async (req: Request, res: Response) => {
      try {
        const { id } = req.params;
        const { name, email, role, organization_id, is_superadmin } = req.body;

        const updates: string[] = [];
        const values: unknown[] = [];
        let paramCount = 1;

        if (name !== undefined) {
          updates.push(`name = $${paramCount++}`);
          values.push(name);
        }
        if (email !== undefined) {
          updates.push(`email = $${paramCount++}`);
          values.push(email);
        }
        if (role !== undefined) {
          updates.push(`role = $${paramCount++}`);
          values.push(role);
        }
        if (organization_id !== undefined) {
          updates.push(`organization_id = $${paramCount++}`);
          values.push(organization_id);
        }
        if (is_superadmin !== undefined) {
          updates.push(`is_superadmin = $${paramCount++}`);
          values.push(is_superadmin);
        }

        if (updates.length === 0) {
          return res.status(400).json({ error: 'No fields to update' });
        }

        updates.push(`updated_at = NOW()`);
        values.push(id);

        await query(
          `UPDATE ${usersTable} SET ${updates.join(', ')} WHERE id = $${paramCount}`,
          values
        );

        res.json({ message: 'User updated' });
      } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
      }
    }
  );

  // DELETE /users/:id - Delete user
  router.delete(
    '/users/:id',
    authenticateAdminToken,
    auditLog('delete_user', 'user'),
    async (req: Request, res: Response) => {
      try {
        const { id } = req.params;

        // Don't allow self-deletion
        if (id === req.adminUser!.id) {
          return res.status(400).json({ error: 'Cannot delete yourself' });
        }

        await query(`DELETE FROM ${usersTable} WHERE id = $1`, [id]);

        res.json({ message: 'User deleted' });
      } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
      }
    }
  );

  // ===================
  // AUDIT LOG ROUTES
  // ===================

  // GET /audit - List audit log entries
  router.get(
    '/audit',
    authenticateAdminToken,
    async (req: Request, res: Response) => {
      try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
        const offset = (page - 1) * limit;
        const action = req.query.action as string;
        const adminUserId = req.query.adminUserId as string;

        let whereClause = '';
        const params: unknown[] = [];

        if (action) {
          whereClause = `WHERE a.action = $1`;
          params.push(action);
        }
        if (adminUserId) {
          whereClause = whereClause
            ? `${whereClause} AND a.admin_user_id = $${params.length + 1}`
            : `WHERE a.admin_user_id = $1`;
          params.push(adminUserId);
        }

        const countResult = await query(
          `SELECT COUNT(*) FROM ${auditLogTable} a ${whereClause}`,
          params
        );
        const total = parseInt(countResult.rows[0].count as string);

        const logsResult = await query(
          `SELECT a.*, u.name as admin_user_name, u.email as admin_user_email
           FROM ${auditLogTable} a
           LEFT JOIN ${usersTable} u ON a.admin_user_id = u.id
           ${whereClause}
           ORDER BY a.created_at DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        );

        res.json({
          data: logsResult.rows,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        });
      } catch (error) {
        console.error('List audit log error:', error);
        res.status(500).json({ error: 'Failed to list audit log' });
      }
    }
  );

  // ===================
  // SYSTEM ROUTES
  // ===================

  // GET /system/health - System health check
  router.get(
    '/system/health',
    authenticateAdminToken,
    async (_req: Request, res: Response) => {
      try {
        // Check database
        const dbStart = Date.now();
        await query('SELECT 1');
        const dbLatency = Date.now() - dbStart;

        res.json({
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          database: {
            status: 'connected',
            latency: dbLatency,
          },
        });
      } catch (error) {
        res.status(503).json({
          status: 'unhealthy',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  );

  return router;
}

// Re-export middleware
export { createAdminMiddleware } from '../middleware/index.js';
export type { AdminMiddlewareConfig } from '../middleware/index.js';
