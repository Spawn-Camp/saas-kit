/**
 * Type definitions for @spawncamp/database
 */

import type { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

/**
 * Database configuration options
 */
export interface DatabaseConfig {
  /** PostgreSQL connection string */
  connectionString: string;
  /** Maximum number of connections in pool */
  maxConnections?: number;
  /** Idle timeout in milliseconds */
  idleTimeoutMs?: number;
  /** Connection timeout in milliseconds */
  connectionTimeoutMs?: number;
  /** Enable query logging */
  logQueries?: boolean;
}

/**
 * Query function signature
 */
export type QueryFunction = <T extends QueryResultRow = any>(
  text: string,
  params?: any[]
) => Promise<QueryResult<T>>;

/**
 * Database client interface
 */
export interface DatabaseClient {
  pool: Pool;
  query: QueryFunction;
  getClient: () => Promise<PoolClient>;
  close: () => Promise<void>;
}

/**
 * Migration file info
 */
export interface MigrationInfo {
  name: string;
  executed: boolean;
  executedAt?: Date;
}

/**
 * Migration runner options
 */
export interface MigrationOptions {
  /** Directory containing SQL migration files */
  migrationsDir: string;
  /** Database client to use */
  client: DatabaseClient;
  /** Log migration progress */
  log?: boolean;
}

/**
 * Shared user record (matches users table schema)
 */
export interface UserRecord {
  id: string;
  organization_id: string | null;
  email: string;
  password_hash: string;
  name: string | null;
  role: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Shared organization record
 */
export interface OrganizationRecord {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
}
