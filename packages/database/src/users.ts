/**
 * User repository - shared user operations for SpawnCamp apps
 */

import type { DatabaseClient, UserRecord, OrganizationRecord } from './types.js';

export interface CreateUserParams {
  email: string;
  passwordHash: string;
  name?: string;
  organizationId?: string;
  role?: string;
}

export interface CreateOrganizationParams {
  name: string;
}

/**
 * Create a user repository bound to a database client
 */
export function createUserRepository(db: DatabaseClient) {
  return {
    /**
     * Find a user by email
     */
    async findByEmail(email: string): Promise<UserRecord | null> {
      const { rows } = await db.query<UserRecord>(
        'SELECT * FROM users WHERE email = $1',
        [email]
      );
      return rows[0] || null;
    },

    /**
     * Find a user by ID
     */
    async findById(id: string): Promise<UserRecord | null> {
      const { rows } = await db.query<UserRecord>(
        'SELECT * FROM users WHERE id = $1',
        [id]
      );
      return rows[0] || null;
    },

    /**
     * Create a new user
     */
    async create(params: CreateUserParams): Promise<UserRecord> {
      const { email, passwordHash, name, organizationId, role = 'member' } = params;

      const { rows } = await db.query<UserRecord>(
        `INSERT INTO users (email, password_hash, name, organization_id, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [email, passwordHash, name || null, organizationId || null, role]
      );

      return rows[0];
    },

    /**
     * Update a user
     */
    async update(
      id: string,
      updates: Partial<Pick<CreateUserParams, 'name' | 'role' | 'organizationId'>>
    ): Promise<UserRecord | null> {
      const setClauses: string[] = ['updated_at = NOW()'];
      const values: any[] = [];
      let paramIndex = 1;

      if (updates.name !== undefined) {
        setClauses.push(`name = $${paramIndex++}`);
        values.push(updates.name);
      }
      if (updates.role !== undefined) {
        setClauses.push(`role = $${paramIndex++}`);
        values.push(updates.role);
      }
      if (updates.organizationId !== undefined) {
        setClauses.push(`organization_id = $${paramIndex++}`);
        values.push(updates.organizationId);
      }

      values.push(id);

      const { rows } = await db.query<UserRecord>(
        `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      return rows[0] || null;
    },

    /**
     * Update user's password hash
     */
    async updatePassword(id: string, passwordHash: string): Promise<boolean> {
      const { rowCount } = await db.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [passwordHash, id]
      );
      return (rowCount ?? 0) > 0;
    },

    /**
     * List users in an organization
     */
    async listByOrganization(organizationId: string): Promise<UserRecord[]> {
      const { rows } = await db.query<UserRecord>(
        'SELECT * FROM users WHERE organization_id = $1 ORDER BY created_at DESC',
        [organizationId]
      );
      return rows;
    },

    /**
     * Delete a user
     */
    async delete(id: string): Promise<boolean> {
      const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [id]);
      return (rowCount ?? 0) > 0;
    },
  };
}

/**
 * Create an organization repository bound to a database client
 */
export function createOrganizationRepository(db: DatabaseClient) {
  return {
    /**
     * Find an organization by ID
     */
    async findById(id: string): Promise<OrganizationRecord | null> {
      const { rows } = await db.query<OrganizationRecord>(
        'SELECT * FROM organizations WHERE id = $1',
        [id]
      );
      return rows[0] || null;
    },

    /**
     * Find an organization by name
     */
    async findByName(name: string): Promise<OrganizationRecord | null> {
      const { rows } = await db.query<OrganizationRecord>(
        'SELECT * FROM organizations WHERE name = $1',
        [name]
      );
      return rows[0] || null;
    },

    /**
     * Create a new organization
     */
    async create(params: CreateOrganizationParams): Promise<OrganizationRecord> {
      const { rows } = await db.query<OrganizationRecord>(
        `INSERT INTO organizations (name) VALUES ($1) RETURNING *`,
        [params.name]
      );
      return rows[0];
    },

    /**
     * Update an organization
     */
    async update(id: string, name: string): Promise<OrganizationRecord | null> {
      const { rows } = await db.query<OrganizationRecord>(
        'UPDATE organizations SET name = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
        [name, id]
      );
      return rows[0] || null;
    },

    /**
     * List all organizations
     */
    async list(): Promise<OrganizationRecord[]> {
      const { rows } = await db.query<OrganizationRecord>(
        'SELECT * FROM organizations ORDER BY name'
      );
      return rows;
    },
  };
}
