/**
 * Database migration runner
 */

import * as fs from 'fs';
import * as path from 'path';
import type { DatabaseClient, MigrationInfo, MigrationOptions } from '../types.js';

/**
 * Run database migrations from a directory
 */
export async function runMigrations(options: MigrationOptions): Promise<void> {
  const { migrationsDir, client, log = true } = options;

  if (log) console.log('[Migrations] Running database migrations...');

  const poolClient = await client.getClient();

  try {
    await poolClient.query('BEGIN');

    // Create migrations tracking table if it doesn't exist
    await poolClient.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Get list of executed migrations
    const { rows: executedMigrations } = await poolClient.query(
      'SELECT name FROM migrations ORDER BY id'
    );
    const executedNames = new Set(executedMigrations.map((m) => m.name));

    // Read migration files
    if (!fs.existsSync(migrationsDir)) {
      if (log) console.log('[Migrations] No migrations directory found, skipping...');
      await poolClient.query('COMMIT');
      return;
    }

    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (!executedNames.has(file)) {
        if (log) console.log(`[Migrations]   Executing: ${file}`);

        const filePath = path.join(migrationsDir, file);
        const sql = fs.readFileSync(filePath, 'utf8');

        await poolClient.query(sql);
        await poolClient.query('INSERT INTO migrations (name) VALUES ($1)', [file]);

        if (log) console.log(`[Migrations]   Completed: ${file}`);
      } else {
        if (log) console.log(`[Migrations]   Skipping (already executed): ${file}`);
      }
    }

    await poolClient.query('COMMIT');
    if (log) console.log('[Migrations] All migrations completed successfully!');
  } catch (error) {
    await poolClient.query('ROLLBACK');
    console.error('[Migrations] Migration failed:', error);
    throw error;
  } finally {
    poolClient.release();
  }
}

/**
 * Get migration status
 */
export async function getMigrationStatus(options: MigrationOptions): Promise<MigrationInfo[]> {
  const { migrationsDir, client } = options;

  // Check if migrations table exists
  const { rows: tables } = await client.query(`
    SELECT EXISTS (
      SELECT FROM information_schema.tables
      WHERE table_name = 'migrations'
    )
  `);

  const tableExists = tables[0]?.exists || false;

  let executedNames: Map<string, Date> = new Map();

  if (tableExists) {
    const { rows } = await client.query(
      'SELECT name, executed_at FROM migrations ORDER BY id'
    );
    executedNames = new Map(rows.map((r) => [r.name, r.executed_at]));
  }

  // Read migration files
  if (!fs.existsSync(migrationsDir)) {
    return [];
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  return files.map((name) => ({
    name,
    executed: executedNames.has(name),
    executedAt: executedNames.get(name),
  }));
}
