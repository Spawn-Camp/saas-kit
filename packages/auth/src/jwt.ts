/**
 * JWT token utilities for SpawnCamp authentication
 */

import jwt from 'jsonwebtoken';
import type { TokenPayload, AuthConfig } from './types.js';

// Extract error types from default export (CommonJS compatibility)
const { JsonWebTokenError, TokenExpiredError } = jwt;

let config: AuthConfig = {
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
  tokenExpiry: '7d',
};

/**
 * Configure JWT settings
 */
export function configureJWT(options: Partial<AuthConfig>): void {
  config = { ...config, ...options };
}

/**
 * Generate a JWT token for a user
 */
export function generateToken(userId: string, organizationId: string): string {
  const payload: TokenPayload = { userId, organizationId };
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.tokenExpiry as string,
  } as jwt.SignOptions);
}

/**
 * Verify and decode a JWT token
 * @throws {JsonWebTokenError} If token is invalid
 * @throws {TokenExpiredError} If token has expired
 */
export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, config.jwtSecret) as TokenPayload;
}

/**
 * Decode a token without verification (for debugging)
 */
export function decodeToken(token: string): TokenPayload | null {
  return jwt.decode(token) as TokenPayload | null;
}

/**
 * Check if a token is expired
 */
export function isTokenExpired(token: string): boolean {
  try {
    const decoded = decodeToken(token);
    if (!decoded || !decoded.exp) return true;
    return Date.now() >= decoded.exp * 1000;
  } catch {
    return true;
  }
}

// Re-export jwt errors for consumers (extracted from default import)
export { JsonWebTokenError, TokenExpiredError };
