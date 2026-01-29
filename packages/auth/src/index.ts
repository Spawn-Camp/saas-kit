/**
 * @spawncamp/auth - Shared authentication package
 *
 * Provides JWT authentication, password hashing, and Express middleware
 * for SpawnCamp products (Chatter, Studio, etc.)
 *
 * @example Backend usage:
 * ```typescript
 * import { configureJWT, generateToken, verifyToken } from '@spawncamp/auth';
 * import { setDatabaseQuery, authenticateToken, requireRole } from '@spawncamp/auth/middleware';
 *
 * // Configure JWT
 * configureJWT({ jwtSecret: process.env.JWT_SECRET });
 *
 * // Set up database query for middleware
 * setDatabaseQuery(yourDbQueryFunction);
 *
 * // Use middleware
 * app.get('/api/protected', authenticateToken, (req, res) => {
 *   res.json({ user: req.user });
 * });
 * ```
 *
 * @example Frontend usage:
 * ```typescript
 * import { useAuthStore, setAuthAPI } from '@spawncamp/auth/react';
 *
 * // Configure API
 * setAuthAPI({
 *   login: (email, password) => api.post('/auth/login', { email, password }),
 *   register: (email, password, name) => api.post('/auth/register', { email, password, name }),
 *   getCurrentUser: () => api.get('/auth/me'),
 * });
 *
 * // Use in component
 * const { user, login, logout, isAuthenticated } = useAuthStore();
 * ```
 */

// JWT utilities
export {
  configureJWT,
  generateToken,
  verifyToken,
  decodeToken,
  isTokenExpired,
  JsonWebTokenError,
  TokenExpiredError,
} from './jwt.js';

// Password utilities
export {
  configurePassword,
  hashPassword,
  comparePassword,
  validatePassword,
} from './password.js';

// Types
export type {
  User,
  UserRole,
  Organization,
  TokenPayload,
  AuthResponse,
  LoginCredentials,
  RegisterData,
  AuthConfig,
  DatabaseQuery,
} from './types.js';
