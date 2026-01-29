/**
 * @spawncamp/database - Shared database utilities
 *
 * Provides PostgreSQL connection pooling, migration runner,
 * and shared repositories for SpawnCamp products.
 *
 * @example
 * ```typescript
 * import { createDatabaseClient, createUserRepository } from '@spawncamp/database';
 * import { runMigrations } from '@spawncamp/database/migrations';
 *
 * // Create database client
 * const db = createDatabaseClient({
 *   connectionString: process.env.DATABASE_URL!,
 *   logQueries: true,
 * });
 *
 * // Run migrations
 * await runMigrations({
 *   migrationsDir: './migrations',
 *   client: db,
 * });
 *
 * // Use repositories
 * const users = createUserRepository(db);
 * const user = await users.findByEmail('user@example.com');
 * ```
 */

// Client
export {
  createDatabaseClient,
  createClientFromEnv,
} from './client.js';

// Repositories
export {
  createUserRepository,
  createOrganizationRepository,
  type CreateUserParams,
  type CreateOrganizationParams,
} from './users.js';

// Types
export type {
  DatabaseConfig,
  DatabaseClient,
  QueryFunction,
  MigrationInfo,
  MigrationOptions,
  UserRecord,
  OrganizationRecord,
} from './types.js';
