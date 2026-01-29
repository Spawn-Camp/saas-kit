# @spawncamp/admin

A complete, reusable admin dashboard system for SaaS applications. Includes authentication, user management, impersonation, audit logging, and React components.

## Features

- **Google OAuth authentication** with domain verification
- **User management** - List, view, edit, delete users
- **Impersonation** - View the app as any user (with audit trail)
- **Audit logging** - Track all admin actions
- **Rate limiting** - Built-in request throttling
- **React components** - Responsive sidebar layout, user list, login page
- **Express routes** - Ready-to-mount API endpoints

## Installation

```bash
npm install @spawncamp/admin
```

## Quick Start

### Backend Setup

```typescript
import express from 'express';
import { createAdminApiRouter } from '@spawncamp/admin/api';

const app = express();

const adminRouter = createAdminApiRouter({
  // JWT secrets (use different secrets for admin and app tokens)
  adminJwtSecret: process.env.ADMIN_JWT_SECRET!,
  appJwtSecret: process.env.JWT_SECRET!,

  // Database query function
  query: (sql, params) => db.query(sql, params),

  // Google OAuth credentials
  googleClientId: process.env.GOOGLE_CLIENT_ID!,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  googleRedirectUri: 'https://yoursite.com/api/admin/auth/google/callback',
  frontendUrl: 'https://yoursite.com',

  // Optional: Restrict to specific domain
  googleWorkspaceDomain: 'yourcompany.com',

  // Optional: Custom table names
  usersTable: 'users',
  organizationsTable: 'organizations',
  auditLogTable: 'audit_log',
});

app.use('/api/admin', adminRouter);
```

### Frontend Setup

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout, AdminLogin, UsersList } from '@spawncamp/admin/components';
import { createAdminAuthStore } from '@spawncamp/admin/stores';
import { LayoutDashboard, Users, FileText } from 'lucide-react';

// Create auth store
const { useAdminAuthStore, adminApi } = createAdminAuthStore({
  apiBasePath: '/api/admin',
  storageKey: 'admin_token',
  loginPath: '/admin/login',
  dashboardPath: '/admin',
});

// Config
const adminConfig = {
  appName: 'MyApp',
  appTitle: 'MyApp Admin',
  dashboardPath: '/admin',
  loginPath: '/admin/login',
};

// Navigation items
const navItems = [
  { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
  { label: 'Users', path: '/admin/users', icon: Users },
  { label: 'Audit Log', path: '/admin/audit', icon: FileText },
];

function AdminApp() {
  const { user, loginWithGoogle, logout, impersonating, endImpersonation, loading } =
    useAdminAuthStore();

  // Show login if not authenticated
  if (!user) {
    return (
      <Routes>
        <Route
          path="/admin/login"
          element={<AdminLogin config={adminConfig} onLogin={loginWithGoogle} loading={loading} />}
        />
        <Route path="/admin/*" element={<Navigate to="/admin/login" />} />
      </Routes>
    );
  }

  return (
    <AdminLayout
      config={adminConfig}
      navItems={navItems}
      user={user}
      impersonating={impersonating}
      onLogout={logout}
      onEndImpersonation={endImpersonation}
    >
      <Routes>
        <Route path="/admin" element={<Dashboard />} />
        <Route
          path="/admin/users"
          element={
            <UsersList
              fetchUsers={async (params) => {
                const res = await adminApi.get('/users', { params });
                return res.data;
              }}
            />
          }
        />
      </Routes>
    </AdminLayout>
  );
}
```

## Database Schema

Required tables:

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  organization_id UUID REFERENCES organizations(id),
  is_superadmin BOOLEAN DEFAULT false,
  profile_picture TEXT,
  auth_provider VARCHAR(20) DEFAULT 'local',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login_at TIMESTAMP
);

-- Organizations table
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Audit log table
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  target_type VARCHAR(50),
  target_id UUID,
  details JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_log_admin ON audit_log(admin_user_id, created_at DESC);
CREATE INDEX idx_audit_log_action ON audit_log(action, created_at DESC);
```

## API Endpoints

### Authentication

| Method | Path | Description |
|--------|------|-------------|
| GET | `/auth/google` | Initiate Google OAuth |
| GET | `/auth/google/callback` | OAuth callback |
| GET | `/auth/me` | Get current admin user |
| POST | `/auth/impersonate` | Start impersonation |

### Users

| Method | Path | Description |
|--------|------|-------------|
| GET | `/users` | List users (paginated) |
| GET | `/users/:id` | Get user details |
| PATCH | `/users/:id` | Update user |
| DELETE | `/users/:id` | Delete user |

### Audit Log

| Method | Path | Description |
|--------|------|-------------|
| GET | `/audit` | List audit entries (paginated) |

### System

| Method | Path | Description |
|--------|------|-------------|
| GET | `/system/health` | Health check |

## Components

### AdminLayout

Main layout with sidebar navigation and user menu.

```tsx
<AdminLayout
  config={config}
  navItems={navItems}
  user={user}
  impersonating={impersonating}
  onLogout={logout}
  onEndImpersonation={endImpersonation}
>
  {children}
</AdminLayout>
```

### AdminLogin

Google OAuth login page.

```tsx
<AdminLogin
  config={config}
  onLogin={loginWithGoogle}
  loading={loading}
/>
```

### UsersList

Paginated user list with search.

```tsx
<UsersList
  fetchUsers={fetchUsers}
  basePath="/admin/users"
  onUserAction={(user, action) => {
    // Handle edit, delete, impersonate
  }}
/>
```

## Customization

### Adding Custom Pages

```tsx
const navItems = [
  ...defaultNavItems,
  { label: 'Billing', path: '/admin/billing', icon: CreditCard },
  { label: 'Analytics', path: '/admin/analytics', icon: BarChart },
];
```

### Custom Styling

Components use Tailwind CSS classes. Override by wrapping with your own styles or modifying the className props.

## Security

- Separate JWT secrets for admin and app tokens
- Admin tokens expire in 4 hours (configurable)
- Impersonation tokens expire in 30 minutes
- All admin actions are logged to audit trail
- Rate limiting (100 requests/minute by default)
- Optional Google Workspace domain verification

## License

MIT
