/**
 * Admin authentication middleware for Express
 *
 * Provides:
 * - JWT token generation and verification
 * - Impersonation token generation
 * - Rate limiting
 * - Audit logging
 * - Google Workspace domain verification
 */

import type { Request, Response, NextFunction, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

/**
 * Configuration for admin middleware
 */
export interface AdminMiddlewareConfig {
  /** JWT secret for admin tokens (separate from app tokens) */
  adminJwtSecret: string;

  /** JWT secret for regular app tokens (used for impersonation) */
  appJwtSecret: string;

  /** Database query function */
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;

  /** Admin token expiry (default: '4h') */
  adminTokenExpiry?: string;

  /** Impersonation token expiry (default: '30m') */
  impersonationTokenExpiry?: string;

  /** Rate limit per minute (default: 100) */
  rateLimitPerMin?: number;

  /** Google Workspace domain for admin access (optional) */
  googleWorkspaceDomain?: string;

  /** Users table name (default: 'users') */
  usersTable?: string;

  /** Audit log table name (default: 'audit_log') */
  auditLogTable?: string;
}

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      adminUser?: {
        id: string;
        email: string;
        name: string;
        is_superadmin: boolean;
      };
    }
  }
}

// Rate limiting state
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

/**
 * Create admin middleware functions with the given configuration
 */
export function createAdminMiddleware(config: AdminMiddlewareConfig) {
  const {
    adminJwtSecret,
    appJwtSecret,
    query,
    adminTokenExpiry = '4h',
    impersonationTokenExpiry = '30m',
    rateLimitPerMin = 100,
    googleWorkspaceDomain,
    usersTable = 'users',
    auditLogTable = 'audit_log',
  } = config;

  /**
   * Generate an admin JWT token
   */
  function generateAdminToken(userId: string): string {
    return jwt.sign(
      { userId, isAdmin: true },
      adminJwtSecret,
      { expiresIn: adminTokenExpiry } as jwt.SignOptions
    );
  }

  /**
   * Generate an impersonation token (uses app secret, not admin secret)
   */
  function generateImpersonationToken(
    userId: string,
    organizationId: string,
    adminUserId: string
  ): string {
    return jwt.sign(
      {
        userId,
        organizationId,
        impersonatedBy: adminUserId,
        isImpersonation: true,
      },
      appJwtSecret,
      { expiresIn: impersonationTokenExpiry } as jwt.SignOptions
    );
  }

  /**
   * Verify admin token and attach user to request
   */
  const authenticateAdminToken: RequestHandler = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'No token provided' });
        return;
      }

      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, adminJwtSecret) as {
        userId: string;
        isAdmin: boolean;
      };

      if (!decoded.isAdmin) {
        res.status(403).json({ error: 'Not an admin token' });
        return;
      }

      // Fetch user from database
      const result = await query(
        `SELECT id, email, name, is_superadmin FROM ${usersTable} WHERE id = $1`,
        [decoded.userId]
      );

      if (result.rows.length === 0) {
        res.status(401).json({ error: 'User not found' });
        return;
      }

      const user = result.rows[0];
      if (!user.is_superadmin) {
        res.status(403).json({ error: 'Not a superadmin' });
        return;
      }

      req.adminUser = {
        id: user.id as string,
        email: user.email as string,
        name: user.name as string,
        is_superadmin: user.is_superadmin as boolean,
      };

      next();
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        res.status(401).json({ error: 'Token expired' });
        return;
      }
      if (error instanceof jwt.JsonWebTokenError) {
        res.status(401).json({ error: 'Invalid token' });
        return;
      }
      console.error('Admin auth error:', error);
      res.status(500).json({ error: 'Authentication failed' });
    }
  };

  /**
   * Require superadmin role (use after authenticateAdminToken)
   */
  const requireSuperadmin: RequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.adminUser?.is_superadmin) {
      res.status(403).json({ error: 'Superadmin required' });
      return;
    }
    next();
  };

  /**
   * Log admin action to audit log
   */
  async function logAdminAction(
    adminUserId: string,
    action: string,
    targetType?: string,
    targetId?: string,
    details?: Record<string, unknown>,
    ipAddress?: string
  ): Promise<void> {
    try {
      await query(
        `INSERT INTO ${auditLogTable}
         (admin_user_id, action, target_type, target_id, details, ip_address)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          adminUserId,
          action,
          targetType || null,
          targetId || null,
          details ? JSON.stringify(details) : null,
          ipAddress || null,
        ]
      );
    } catch (error) {
      console.error('Failed to log admin action:', error);
    }
  }

  /**
   * Middleware factory for automatic audit logging
   */
  function auditLog(
    action: string,
    targetType?: string
  ): RequestHandler {
    return async (
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json to log after successful response
      res.json = function (body: unknown) {
        // Only log on success (2xx status)
        if (res.statusCode >= 200 && res.statusCode < 300 && req.adminUser) {
          const targetId =
            (req.params?.id as string) ||
            (req.body?.id as string) ||
            (req.query?.id as string);

          logAdminAction(
            req.adminUser.id,
            action,
            targetType,
            targetId,
            {
              method: req.method,
              path: req.path,
              query: req.query,
              // Don't log sensitive body fields
              body: sanitizeBody(req.body),
            },
            req.ip || req.headers['x-forwarded-for'] as string
          );
        }

        return originalJson(body);
      };

      next();
    };
  }

  /**
   * Rate limiting middleware
   */
  const rateLimit: RequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const key = req.adminUser?.id || req.ip || 'anonymous';
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute

    let entry = rateLimitMap.get(key);

    if (!entry || now > entry.resetTime) {
      entry = { count: 0, resetTime: now + windowMs };
      rateLimitMap.set(key, entry);
    }

    entry.count++;

    if (entry.count > rateLimitPerMin) {
      res.status(429).json({
        error: 'Too many requests',
        retryAfter: Math.ceil((entry.resetTime - now) / 1000),
      });
      return;
    }

    next();
  };

  /**
   * Verify Google Workspace domain (if configured)
   */
  function verifyGoogleWorkspaceDomain(email: string): boolean {
    if (!googleWorkspaceDomain) return true;
    return email.endsWith(`@${googleWorkspaceDomain}`);
  }

  return {
    generateAdminToken,
    generateImpersonationToken,
    authenticateAdminToken,
    requireSuperadmin,
    logAdminAction,
    auditLog,
    rateLimit,
    verifyGoogleWorkspaceDomain,
  };
}

/**
 * Sanitize request body for audit logging (remove sensitive fields)
 */
function sanitizeBody(body: Record<string, unknown>): Record<string, unknown> {
  if (!body || typeof body !== 'object') return {};

  const sensitiveFields = ['password', 'token', 'secret', 'key', 'credential'];
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(body)) {
    if (sensitiveFields.some((f) => key.toLowerCase().includes(f))) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

// Clean up rate limit map periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitMap.entries()) {
    if (now > entry.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 60 * 1000);
