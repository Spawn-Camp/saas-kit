/**
 * PostgreSQL database client for SpawnCamp applications
 */

import pg from 'pg';
import type { DatabaseConfig, DatabaseClient, QueryFunction } from './types.js';

const { Pool } = pg;

/**
 * Default configuration values
 */
const DEFAULTS = {
  maxConnections: 20,
  idleTimeoutMs: 30000,
  connectionTimeoutMs: 2000,
  logQueries: false,
};

/**
 * Create a database client with connection pool
 */
export function createDatabaseClient(config: DatabaseConfig): DatabaseClient {
  const options = {
    connectionString: config.connectionString,
    max: config.maxConnections ?? DEFAULTS.maxConnections,
    idleTimeoutMillis: config.idleTimeoutMs ?? DEFAULTS.idleTimeoutMs,
    connectionTimeoutMillis: config.connectionTimeoutMs ?? DEFAULTS.connectionTimeoutMs,
  };

  const pool = new Pool(options);
  const logQueries = config.logQueries ?? DEFAULTS.logQueries;

  // Connection event handlers
  pool.on('connect', () => {
    console.log('[Database] Connected to PostgreSQL');
  });

  pool.on('error', (err) => {
    console.error('[Database] Unexpected error:', err);
  });

  /**
   * Execute a query with optional parameter binding
   */
  const query: QueryFunction = async (text, params) => {
    const start = Date.now();
    try {
      const result = await pool.query(text, params);
      if (logQueries) {
        const duration = Date.now() - start;
        console.log('[Database] Query', {
          text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
          duration,
          rows: result.rowCount,
        });
      }
      return result;
    } catch (error) {
      console.error('[Database] Query error:', error);
      throw error;
    }
  };

  /**
   * Get a client from the pool for transactions
   */
  const getClient = () => pool.connect();

  /**
   * Close the connection pool
   */
  const close = async () => {
    await pool.end();
    console.log('[Database] Connection pool closed');
  };

  return {
    pool,
    query,
    getClient,
    close,
  };
}

/**
 * Create a database client from environment variables
 * Uses DATABASE_URL by default
 */
export function createClientFromEnv(envVar = 'DATABASE_URL'): DatabaseClient {
  const connectionString = process.env[envVar];
  if (!connectionString) {
    throw new Error(`Environment variable ${envVar} is not set`);
  }

  return createDatabaseClient({
    connectionString,
    logQueries: process.env.LOG_QUERIES === 'true',
  });
}
