# @spawncamp/jobs

Background job scheduler with cron, in-memory locks, and tier-based execution.

## Features

- **Cron scheduling** - Schedule jobs with standard cron expressions
- **In-memory locks** - Prevent concurrent execution of the same job
- **Staggered startup** - Reduce memory pressure during initialization
- **Job status tracking** - Monitor running state, last run, duration, errors
- **Manual triggers** - Run jobs on-demand via API
- **Tier-based polling** - SaaS subscription tier configurations

## Installation

```bash
npm install @spawncamp/jobs
```

## Quick Start

```typescript
import { createScheduler } from '@spawncamp/jobs';

const scheduler = createScheduler({
  logging: true,
  trackMemory: true,
  startupDelay: 5000,  // Wait 5s before starting jobs
});

// Register a job
scheduler.register({
  name: 'cleanup',
  schedule: '0 3 * * *',  // Daily at 3 AM UTC
  description: 'Clean up old records',
  startupDelay: 0,  // Start immediately
  handler: async () => {
    console.log('Cleaning up...');
    await db.deleteOldRecords();
  },
});

// Register multiple jobs
scheduler.registerAll([
  {
    name: 'send-digests',
    schedule: '0 14 * * *',  // 2 PM UTC (6 AM PT)
    description: 'Send morning digest emails',
    startupDelay: 10000,  // Start 10s after cleanup
    handler: async () => {
      await sendDigestEmails();
    },
  },
  {
    name: 'recalculate-scores',
    schedule: '0 * * * *',  // Every hour
    handler: async () => {
      await recalculateScores();
    },
  },
]);

// Start the scheduler
scheduler.start();
```

## Manual Triggers

```typescript
// Trigger a job manually
const result = await scheduler.trigger('cleanup');
// { success: true, message: 'cleanup completed', duration: 1234 }

// Get job status
const status = scheduler.getStatus();
// {
//   cleanup: { name: 'cleanup', running: false, lastRun: Date, runCount: 5 },
//   'send-digests': { ... }
// }

// Check if job is running (for external APIs)
if (!scheduler.isJobRunning('cleanup')) {
  await scheduler.trigger('cleanup');
}
```

## Express Integration

```typescript
import express from 'express';
import { createScheduler } from '@spawncamp/jobs';

const app = express();
const scheduler = createScheduler();

// Admin API for job management
app.get('/api/admin/jobs/status', (req, res) => {
  res.json(scheduler.getStatus());
});

app.post('/api/admin/jobs/trigger/:name', async (req, res) => {
  const result = await scheduler.trigger(req.params.name);
  res.json(result);
});
```

## Tier-Based Polling

For SaaS apps with subscription tiers:

```typescript
import { createScheduler, createTierManager, DEFAULT_TIER_SCHEDULES } from '@spawncamp/jobs';

// Create tier manager
const tierManager = createTierManager({
  // Override defaults
  customSchedules: {
    free: {
      pollsPerDay: 1,
      pollHours: [6],
      manualSyncLimit: 2,
      aiBudgetCents: 50,
    },
    pro: {
      pollsPerDay: 3,
      pollHours: [6, 14, 22],
      manualSyncLimit: -1,  // unlimited
      aiBudgetCents: 1500,
    },
  },

  // Optional: Load from database
  loadFromDb: async () => {
    const rows = await db.query('SELECT * FROM tier_poll_schedules');
    return rows.reduce((acc, row) => {
      acc[row.tier] = {
        pollsPerDay: row.polls_per_day,
        pollHours: row.poll_hours,
        manualSyncLimit: row.manual_sync_limit,
        aiBudgetCents: row.ai_budget_cents,
      };
      return acc;
    }, {});
  },
});

// Register tier-based polling job
scheduler.register({
  name: 'tier-polling',
  schedule: '0 * * * *',  // Check every hour
  handler: async () => {
    const currentHour = new Date().getUTCHours();
    const orgs = await db.getActiveOrgs();
    const orgsDue = tierManager.filterOrgsDueForPolling(orgs, currentHour);

    for (const org of orgsDue) {
      console.log(`Polling org "${org.name}" (tier: ${org.tier})`);
      await pollOrgIntegrations(org.id);
      await db.updateLastPollTime(org.id);
    }
  },
});
```

### Manual Sync Limiting

```typescript
// Check if org can do manual sync
const check = await tierManager.canManualSync('free', currentSyncCount);
// {
//   allowed: true,
//   remaining: 1,
//   limit: 2,
//   resetsAt: Date,
//   tier: 'free',
//   isUnlimited: false,
//   pollsPerDay: 1
// }

if (!check.allowed) {
  throw new Error(`Manual sync limit reached. Resets at ${check.resetsAt}`);
}
```

## API Reference

### createScheduler(config)

Create a job scheduler.

```typescript
const scheduler = createScheduler({
  autoStart: true,      // Start when first job registered
  startupDelay: 0,      // Global delay before starting
  logging: true,        // Log job execution
  logger: console.log,  // Custom logger
  trackMemory: false,   // Log memory usage
});
```

### scheduler.register(job)

Register a single job.

```typescript
scheduler.register({
  name: string;         // Unique identifier
  schedule: string;     // Cron expression
  handler: () => Promise<void>;
  description?: string;
  startupDelay?: number;  // Additional delay for this job
  enabled?: boolean;      // Default: true
});
```

### scheduler.start() / scheduler.stop()

Control the scheduler lifecycle.

### scheduler.trigger(name)

Manually run a job.

### scheduler.getStatus()

Get status of all jobs.

### scheduler.isJobRunning(name)

Check if a specific job is running.

### createTierManager(options)

Create a tier configuration manager.

```typescript
const tierManager = createTierManager({
  customSchedules?: TierConfig;
  cacheTtl?: number;  // Default: 5 minutes
  loadFromDb?: () => Promise<TierConfig | null>;
});
```

## Default Tier Schedules

```typescript
const DEFAULT_TIER_SCHEDULES = {
  free: {
    pollsPerDay: 1,
    pollHours: [6],
    manualSyncLimit: 2,
    aiBudgetCents: 50,
  },
  starter: {
    pollsPerDay: 1,
    pollHours: [6],
    manualSyncLimit: 3,
    aiBudgetCents: 300,
  },
  pro: {
    pollsPerDay: 3,
    pollHours: [6, 14, 22],
    manualSyncLimit: -1,
    aiBudgetCents: 1500,
  },
  growth: {
    pollsPerDay: 6,
    pollHours: [2, 6, 10, 14, 18, 22],
    manualSyncLimit: -1,
    aiBudgetCents: 4000,
  },
};
```

## License

MIT
