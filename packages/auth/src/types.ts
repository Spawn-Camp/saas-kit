/**
 * Shared authentication types for SpawnCamp products
 */

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  organization_id: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
}

export type UserRole = 'admin' | 'member' | 'viewer';

export interface Organization {
  id: string;
  name: string;
  created_at?: string;
}

export interface TokenPayload {
  userId: string;
  organizationId: string;
  iat?: number;
  exp?: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  organizationName?: string;
}

// Express request extension
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export interface AuthConfig {
  jwtSecret: string;
  tokenExpiry?: string; // e.g., '7d', '24h'
  saltRounds?: number;
}

export interface DatabaseQuery {
  (sql: string, params?: any[]): Promise<{ rows: any[] }>;
}
