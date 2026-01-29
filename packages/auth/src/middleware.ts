/**
 * Express middleware for SpawnCamp authentication
 */

import type { Request, Response, NextFunction } from 'express';
import { verifyToken, JsonWebTokenError, TokenExpiredError } from './jwt.js';
import type { User, UserRole, DatabaseQuery } from './types.js';

// Database query function - must be set by the consuming application
let queryFn: DatabaseQuery | null = null;

/**
 * Set the database query function for middleware to use
 * Must be called before using authenticateToken middleware
 */
export function setDatabaseQuery(query: DatabaseQuery): void {
  queryFn = query;
}

/**
 * Middleware to authenticate JWT token and attach user to request
 * Requires setDatabaseQuery() to be called first
 */
export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const decoded = verifyToken(token);

    if (!queryFn) {
      console.error('[Auth] Database query function not set. Call setDatabaseQuery() first.');
      res.status(500).json({ error: 'Server configuration error' });
      return;
    }

    // Fetch user details from database
    const result = await queryFn(
      'SELECT id, email, name, role, organization_id FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    // Attach user to request
    req.user = result.rows[0] as User;
    next();
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      res.status(403).json({ error: 'Invalid token' });
      return;
    }
    if (error instanceof TokenExpiredError) {
      res.status(403).json({ error: 'Token expired' });
      return;
    }
    res.status(500).json({ error: 'Authentication failed' });
  }
}

/**
 * Middleware to check if user has required role(s)
 * Must be used after authenticateToken
 */
export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!roles.includes(req.user.role as UserRole)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}

/**
 * Middleware to ensure user belongs to an organization
 * Must be used after authenticateToken
 */
export function requireOrganization(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user || !req.user.organization_id) {
    res.status(401).json({ error: 'Organization context required' });
    return;
  }
  next();
}

/**
 * Optional authentication middleware - doesn't fail if no token provided
 * Useful for endpoints that behave differently for authenticated vs anonymous users
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      next();
      return;
    }

    const decoded = verifyToken(token);

    if (queryFn) {
      const result = await queryFn(
        'SELECT id, email, name, role, organization_id FROM users WHERE id = $1',
        [decoded.userId]
      );

      if (result.rows.length > 0) {
        req.user = result.rows[0] as User;
      }
    }

    next();
  } catch {
    // Token invalid or expired, but that's okay for optional auth
    next();
  }
}
