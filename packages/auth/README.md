# @spawncamp/auth

Shared authentication package for SpawnCamp products (Chatter, Studio).

## Features

- JWT token generation and verification
- Password hashing with bcrypt
- Express middleware (authenticateToken, requireRole, requireOrganization)
- React/Zustand auth store with persistence
- TypeScript support

## Installation

```bash
npm install @spawncamp/auth
```

## Backend Usage

### Setup

```typescript
import express from 'express';
import { configureJWT, generateToken, hashPassword, comparePassword } from '@spawncamp/auth';
import { setDatabaseQuery, authenticateToken, requireRole, requireOrganization } from '@spawncamp/auth/middleware';
import { query } from './your-db-client';

// Configure JWT secret
configureJWT({
  jwtSecret: process.env.JWT_SECRET!,
  tokenExpiry: '7d', // optional, defaults to 7d
});

// Set database query function for middleware
setDatabaseQuery(query);

const app = express();
```

### Login Route

```typescript
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  // Find user
  const result = await query('SELECT * FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const user = result.rows[0];

  // Verify password
  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Generate token
  const token = generateToken(user.id, user.organization_id);

  res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
});
```

### Protected Routes

```typescript
// Require authentication
app.get('/api/protected', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// Require specific role
app.get('/api/admin', authenticateToken, requireRole('admin'), (req, res) => {
  res.json({ message: 'Admin only' });
});

// Require organization context
app.get('/api/org-data', authenticateToken, requireOrganization, (req, res) => {
  // req.user.organization_id is guaranteed to exist
  res.json({ orgId: req.user.organization_id });
});
```

## Frontend Usage

### Setup

```typescript
// src/lib/auth-setup.ts
import { setAuthAPI } from '@spawncamp/auth/react';
import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Configure auth API
setAuthAPI({
  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('auth_token', data.token);
    return data;
  },
  register: async (email, password, name, organizationName) => {
    const { data } = await api.post('/auth/register', { email, password, name, organizationName });
    localStorage.setItem('auth_token', data.token);
    return data;
  },
  getCurrentUser: async () => {
    const { data } = await api.get('/auth/me');
    return data.user;
  },
});
```

### In Components

```tsx
import { useAuthStore } from '@spawncamp/auth/react';

function LoginPage() {
  const { login, isLoading, error } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email, password);
    // Redirect on success
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="error">{error}</div>}
      {/* ... form fields ... */}
    </form>
  );
}

function App() {
  const { user, isAuthenticated, logout, fetchCurrentUser } = useAuthStore();

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div>
      <p>Welcome, {user?.name}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

## User Schema

The middleware expects a `users` table with at least these columns:

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  role VARCHAR(50) DEFAULT 'member',
  organization_id UUID REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW()
);
```

## API

### JWT

- `configureJWT(options)` - Set JWT secret and expiry
- `generateToken(userId, organizationId)` - Create a JWT
- `verifyToken(token)` - Verify and decode a JWT
- `decodeToken(token)` - Decode without verification
- `isTokenExpired(token)` - Check if token is expired

### Password

- `hashPassword(password)` - Hash a password
- `comparePassword(password, hash)` - Verify a password
- `validatePassword(password)` - Check password strength

### Middleware

- `setDatabaseQuery(queryFn)` - Set DB query function
- `authenticateToken` - Require valid JWT
- `requireRole(...roles)` - Require specific role(s)
- `requireOrganization` - Require organization context
- `optionalAuth` - Attach user if token provided

### React Store

- `useAuthStore()` - Zustand hook with auth state and actions
- `setAuthAPI(api)` - Configure API implementation
- `getStoredToken()` - Get token from storage
- `setStoredToken(token)` - Set token in storage
