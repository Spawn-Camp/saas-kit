# @spawncamp/database

Shared database utilities for SpawnCamp products (Chatter, Studio).

## Features

- PostgreSQL connection pooling with `pg`
- Migration runner for SQL files
- Shared repositories (users, organizations)
- TypeScript support

## Installation

```bash
npm install @spawncamp/database
```

## Usage

### Database Client

```typescript
import { createDatabaseClient, createClientFromEnv } from '@spawncamp/database';

// From explicit config
const db = createDatabaseClient({
  connectionString: 'postgresql://user:pass@localhost:5432/dbname',
  maxConnections: 20,
  logQueries: true,
});

// Or from environment variable
const db = createClientFromEnv('DATABASE_URL');

// Execute queries
const result = await db.query('SELECT * FROM users WHERE email = $1', ['user@example.com']);

// Get client for transactions
const client = await db.getClient();
try {
  await client.query('BEGIN');
  // ... transaction operations
  await client.query('COMMIT');
} catch (e) {
  await client.query('ROLLBACK');
  throw e;
} finally {
  client.release();
}

// Close pool when shutting down
await db.close();
```

### Migrations

```typescript
import { createClientFromEnv } from '@spawncamp/database';
import { runMigrations, getMigrationStatus } from '@spawncamp/database/migrations';
import path from 'path';

const db = createClientFromEnv();

// Run all pending migrations
await runMigrations({
  migrationsDir: path.join(__dirname, 'migrations'),
  client: db,
  log: true,
});

// Check migration status
const status = await getMigrationStatus({
  migrationsDir: path.join(__dirname, 'migrations'),
  client: db,
});
console.log(status);
// [{ name: '001_initial.sql', executed: true, executedAt: Date },
//  { name: '002_add_index.sql', executed: false }]
```

### Repositories

```typescript
import { createDatabaseClient, createUserRepository, createOrganizationRepository } from '@spawncamp/database';

const db = createDatabaseClient({ connectionString: process.env.DATABASE_URL! });

// User repository
const users = createUserRepository(db);

// Find user
const user = await users.findByEmail('user@example.com');
const userById = await users.findById('uuid-here');

// Create user
const newUser = await users.create({
  email: 'new@example.com',
  passwordHash: 'hashed_password',
  name: 'New User',
  organizationId: 'org-uuid',
  role: 'member',
});

// Update user
await users.update(user.id, { name: 'Updated Name', role: 'admin' });

// Organization repository
const orgs = createOrganizationRepository(db);
const org = await orgs.create({ name: 'Acme Corp' });
```

## Shared Migrations

The package includes base migrations for the shared schema:

- `001_shared_base.sql` - organizations and users tables

Apps can copy these to their migrations directory or run them directly:

```typescript
import { runMigrations } from '@spawncamp/database/migrations';
import path from 'path';

// Run shared migrations from the package
await runMigrations({
  migrationsDir: path.join(require.resolve('@spawncamp/database'), '../..', 'migrations'),
  client: db,
});

// Then run app-specific migrations
await runMigrations({
  migrationsDir: path.join(__dirname, 'migrations'),
  client: db,
});
```

## Schema

The shared schema includes:

### organizations
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(255) | Organization name |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update time |

### users
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| organization_id | UUID | FK to organizations |
| email | VARCHAR(255) | Unique email |
| password_hash | VARCHAR(255) | Bcrypt hash |
| name | VARCHAR(255) | Display name |
| role | VARCHAR(50) | admin, member, viewer |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update time |

## API

### Client

- `createDatabaseClient(config)` - Create a new database client
- `createClientFromEnv(envVar?)` - Create client from environment variable

### Migrations

- `runMigrations(options)` - Run pending migrations
- `getMigrationStatus(options)` - Get migration status

### Repositories

- `createUserRepository(client)` - User CRUD operations
- `createOrganizationRepository(client)` - Organization CRUD operations
