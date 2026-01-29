# @spawncamp/updates

Changelog and announcements system with banners, targeting rules, and React components.

## Features

- **Changelog entries** - Versioned updates with tags, images, and scheduling
- **Banners** - Dismissible announcements with targeting rules
- **Time-based visibility** - Schedule start/end times for banners
- **Targeting rules** - Show to specific plans, orgs, or user segments
- **React components** - Ready-to-use modal, button, and banner components
- **Hooks** - State management for changelog and banners

## Installation

```bash
npm install @spawncamp/updates
```

## Quick Start

### Changelog

```typescript
import { filterPublished, sortByDate, countUnread } from '@spawncamp/updates';

// Get published entries sorted by date
const published = sortByDate(filterPublished(entries));

// Count unread for a user
const unread = countUnread(entries, user.lastViewedAt);

// Group by month for display
const grouped = groupByMonth(published);
```

### Banners with Targeting

```typescript
import { filterBanners, evaluateTargeting } from '@spawncamp/updates';

const context = {
  userId: user.id,
  organizationId: user.orgId,
  plan: 'pro',
  integrations: ['discord', 'github'],
  userCreatedAt: user.createdAt,
};

// Filter banners based on targeting, time, and dismissal
const visibleBanners = filterBanners(allBanners, context, dismissedIds);
```

## React Components

### Changelog Modal

```tsx
import { useChangelog, ChangelogButton, ChangelogModal } from '@spawncamp/updates/react';

function App() {
  const changelog = useChangelog({
    entries,
    initialLastViewedAt: user.lastViewedChangelog,
    onMarkViewed: (timestamp) => {
      api.updateUser({ lastViewedChangelog: timestamp });
    },
  });

  return (
    <>
      <ChangelogButton
        unreadCount={changelog.unreadCount}
        onClick={changelog.open}
        variant="icon-text"
        text="What's New"
      />
      <ChangelogModal
        isOpen={changelog.isOpen}
        onClose={changelog.close}
        entries={changelog.publishedEntries}
        renderContent={(content) => <ReactMarkdown>{content}</ReactMarkdown>}
      />
    </>
  );
}
```

### Banners

```tsx
import { useBanners, BannerStack } from '@spawncamp/updates/react';

function App() {
  const banners = useBanners({
    banners: allBanners,
    context: {
      plan: user.plan,
      organizationId: user.orgId,
      integrations: user.integrations,
    },
    onDismiss: (id) => analytics.track('banner_dismissed', { bannerId: id }),
  });

  return (
    <BannerStack
      banners={banners.visibleBanners}
      onDismiss={banners.dismiss}
      darkMode={theme === 'dark'}
    />
  );
}
```

## Types

### ChangelogEntry

```typescript
interface ChangelogEntry {
  id: string;
  title: string;
  content: string;           // Markdown content
  tags: ChangelogTag[];
  publishedAt: string | null;
  isDraft?: boolean;
  imageUrl?: string;
  learnMoreUrl?: string;
}

interface ChangelogTag {
  id: string;
  name: string;
  color: string;  // Hex color
}
```

### Banner

```typescript
interface Banner {
  id: string;
  type: 'error' | 'warning' | 'info' | 'success';
  message: string;
  linkUrl?: string;
  linkText?: string;
  dismissible: boolean;
  startsAt?: string;    // ISO date
  endsAt?: string;      // ISO date
  targeting?: BannerTargeting;
  isActive: boolean;
}

interface BannerTargeting {
  plans?: string[];              // Show to specific plans
  organizationIds?: string[];    // Show to specific orgs
  excludeOrganizationIds?: string[];  // Hide from specific orgs
  integrations?: string[];       // Require specific integrations
  userCreatedAfter?: string;     // New users only
  userCreatedBefore?: string;    // Old users only
  metadata?: Record<string, any>;  // Custom key-value matches
}
```

## API Reference

### Changelog Utilities

| Function | Description |
|----------|-------------|
| `isPublished(entry)` | Check if entry is published |
| `filterPublished(entries)` | Filter to published entries only |
| `sortByDate(entries, order)` | Sort by published date |
| `filterByTag(entries, tagId)` | Filter by tag |
| `countUnread(entries, lastViewedAt)` | Count unread entries |
| `getLatestEntry(entries)` | Get most recent entry |
| `groupByMonth(entries)` | Group entries by month |
| `searchEntries(entries, query)` | Search by title/content |
| `stripMarkdown(content)` | Strip markdown for plain text |

### Targeting Utilities

| Function | Description |
|----------|-------------|
| `isWithinTimeWindow(banner, now)` | Check time constraints |
| `evaluateTargeting(targeting, context)` | Evaluate targeting rules |
| `filterBanners(banners, context, dismissed)` | Filter visible banners |
| `sortBannersByPriority(banners)` | Sort by type priority |
| `buildTargetingSummary(targeting)` | Human-readable summary |

### React Hooks

#### useChangelog

```typescript
const {
  publishedEntries,  // Filtered and sorted entries
  unreadCount,       // Number of unread
  isOpen,            // Modal state
  open,              // Open modal
  close,             // Close and mark read
  markAllRead,       // Mark read without opening
  userState,         // { lastViewedAt, unreadCount }
} = useChangelog({ entries, onMarkViewed });
```

#### useBanners

```typescript
const {
  visibleBanners,   // Filtered banners
  dismissedIds,     // Dismissed banner IDs
  dismiss,          // Dismiss a banner
  clearDismissed,   // Clear all dismissed
  isDismissed,      // Check if dismissed
} = useBanners({ banners, context, onDismiss });
```

## Default Tags

```typescript
import { DEFAULT_CHANGELOG_TAGS } from '@spawncamp/updates';

// [
//   { id: 'new', name: 'New', color: '#22c55e' },
//   { id: 'improved', name: 'Improved', color: '#3b82f6' },
//   { id: 'fixed', name: 'Fixed', color: '#f59e0b' },
//   { id: 'breaking', name: 'Breaking', color: '#ef4444' },
// ]
```

## Banner Colors

```typescript
import { BANNER_TYPE_COLORS, BANNER_TYPE_COLORS_DARK } from '@spawncamp/updates';

// Light mode
// {
//   error: { bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
//   warning: { bg: '#fffbeb', border: '#fde68a', text: '#92400e' },
//   info: { bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af' },
//   success: { bg: '#f0fdf4', border: '#bbf7d0', text: '#166534' },
// }
```

## License

MIT
