# SaaS Kit

Open-source infrastructure toolkit for building SaaS applications. Battle-tested packages extracted from [Chatter](https://chatter.plus) - a feedback aggregation platform serving real users in production.

## Packages

| Package | Description | npm |
|---------|-------------|-----|
| [@saas-kit/auth](./packages/auth) | JWT authentication, password hashing, Express middleware, React auth store | [![npm](https://img.shields.io/npm/v/@saas-kit/auth)](https://www.npmjs.com/package/@saas-kit/auth) |
| [@saas-kit/database](./packages/database) | PostgreSQL client pooling, migrations, repositories | [![npm](https://img.shields.io/npm/v/@saas-kit/database)](https://www.npmjs.com/package/@saas-kit/database) |
| [@saas-kit/email](./packages/email) | Email templates, Resend integration, webhook handling | [![npm](https://img.shields.io/npm/v/@saas-kit/email)](https://www.npmjs.com/package/@saas-kit/email) |
| [@saas-kit/jobs](./packages/jobs) | Cron scheduler with locks, tier-based SaaS polling | [![npm](https://img.shields.io/npm/v/@saas-kit/jobs)](https://www.npmjs.com/package/@saas-kit/jobs) |
| [@saas-kit/blog](./packages/blog) | Static blog system with admin editor | [![npm](https://img.shields.io/npm/v/@saas-kit/blog)](https://www.npmjs.com/package/@saas-kit/blog) |
| [@saas-kit/admin](./packages/admin) | Admin dashboard framework with audit logging | [![npm](https://img.shields.io/npm/v/@saas-kit/admin)](https://www.npmjs.com/package/@saas-kit/admin) |
| [@saas-kit/updates](./packages/updates) | Changelog and banners with targeting rules | [![npm](https://img.shields.io/npm/v/@saas-kit/updates)](https://www.npmjs.com/package/@saas-kit/updates) |
| [@saas-kit/docs](./packages/docs) | Filesystem-based documentation editor | [![npm](https://img.shields.io/npm/v/@saas-kit/docs)](https://www.npmjs.com/package/@saas-kit/docs) |

## Quick Start

```bash
# Install individual packages
npm install @saas-kit/auth @saas-kit/email @saas-kit/jobs
```

## Package Highlights

### Auth
JWT authentication with Express middleware and React integration.

```typescript
import { generateToken, verifyToken, hashPassword } from '@saas-kit/auth';
import { authenticateToken } from '@saas-kit/auth/middleware';
import { useAuthStore } from '@saas-kit/auth/react';

// Generate JWT
const token = generateToken({ userId: '123', role: 'admin' }, secret);

// Express middleware
app.use('/api', authenticateToken(secret));

// React store (Zustand)
const { user, login, logout } = useAuthStore();
```

### Email
Beautiful email templates with Resend integration.

```typescript
import { createEmailClient, buildEmailHtml } from '@saas-kit/email';

const email = createEmailClient({ resendApiKey: process.env.RESEND_API_KEY });

await email.send({
  to: 'user@example.com',
  subject: 'Welcome!',
  html: buildEmailHtml({
    title: 'Welcome to Our App',
    preheader: 'Get started in minutes',
    blocks: [
      { type: 'text', content: 'Thanks for signing up!' },
      { type: 'button', text: 'Get Started', url: 'https://app.example.com' },
    ],
  }),
});
```

### Jobs
Cron-based job scheduler with SaaS tier support.

```typescript
import { createScheduler, createTierManager } from '@saas-kit/jobs';

const scheduler = createScheduler({ logging: true });

scheduler.register({
  name: 'daily-cleanup',
  schedule: '0 3 * * *',  // 3 AM daily
  handler: async () => {
    await db.cleanupOldRecords();
  },
});

// Tier-based polling for SaaS
const tierManager = createTierManager();
const orgsDue = tierManager.filterOrgsDueForPolling(orgs, currentHour);
```

### Updates (Changelog & Banners)
In-app changelog and targeted announcements.

```tsx
import { useChangelog, ChangelogButton, ChangelogModal } from '@saas-kit/updates/react';
import { filterBanners } from '@saas-kit/updates';

// Changelog with unread tracking
const changelog = useChangelog({ entries, onMarkViewed: saveToServer });

<ChangelogButton unreadCount={changelog.unreadCount} onClick={changelog.open} />
<ChangelogModal isOpen={changelog.isOpen} onClose={changelog.close} entries={changelog.publishedEntries} />

// Targeted banners
const visible = filterBanners(banners, { plan: 'pro', organizationId: org.id });
```

### Docs
Filesystem-based documentation with history.

```typescript
import { createDocsManager } from '@saas-kit/docs';
import { createDocsRouter } from '@saas-kit/docs/express';

const docs = createDocsManager({ basePath: './docs' });

// Read with history
const doc = await docs.readDocument('getting-started.md');
const history = await docs.getHistory('getting-started.md');

// Express API
app.use('/api/admin/docs', createDocsRouter({ manager: docs }));
```

## Development

```bash
# Clone the repo
git clone https://github.com/spawncamp/saas-kit.git
cd saas-kit

# Install dependencies
npm install

# Build all packages
npm run build

# Build specific package
npm run build:auth
```

## Philosophy

- **Production-ready** - Extracted from real apps serving real users
- **TypeScript-first** - Full type safety with declaration files
- **Minimal dependencies** - Only what's necessary
- **Framework-agnostic** - Core logic works anywhere, with optional React/Express integrations
- **Customizable** - Sensible defaults, full override capability

## Contributing

Contributions welcome! Please read our [Contributing Guide](./CONTRIBUTING.md) first.

## Used In Production

- [Chatter](https://chatter.plus) - Feedback aggregation platform for product teams

## License

MIT © [SpawnCamp](https://spawncamp.dev)
