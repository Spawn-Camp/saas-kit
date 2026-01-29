/**
 * @spawncamp/jobs - Background job scheduler
 *
 * Features:
 * - Cron-based scheduling with node-cron
 * - In-memory locks to prevent concurrent execution
 * - Staggered startup to reduce memory pressure
 * - Job status tracking and manual triggers
 * - Tier-based polling configuration
 *
 * @example Basic usage
 * ```typescript
 * import { createScheduler } from '@spawncamp/jobs';
 *
 * const scheduler = createScheduler({
 *   logging: true,
 *   trackMemory: true,
 * });
 *
 * scheduler.register({
 *   name: 'cleanup',
 *   schedule: '0 3 * * *',  // Daily at 3 AM
 *   description: 'Clean up old records',
 *   handler: async () => {
 *     await db.deleteOldRecords();
 *   },
 * });
 *
 * scheduler.start();
 * ```
 *
 * @example With tier-based polling
 * ```typescript
 * import { createScheduler, createTierManager } from '@spawncamp/jobs';
 *
 * const tierManager = createTierManager({
 *   loadFromDb: async () => db.loadTierSchedules(),
 * });
 *
 * scheduler.register({
 *   name: 'tier-polling',
 *   schedule: '0 * * * *',  // Every hour
 *   handler: async () => {
 *     const currentHour = new Date().getUTCHours();
 *     const orgs = await db.getActiveOrgs();
 *     const orgsDue = tierManager.filterOrgsDueForPolling(orgs, currentHour);
 *
 *     for (const org of orgsDue) {
 *       await pollOrg(org.id);
 *       await db.updateLastPollTime(org.id);
 *     }
 *   },
 * });
 * ```
 */

// Types
export type {
  JobHandler,
  JobDefinition,
  JobStatus,
  SchedulerConfig,
  TriggerResult,
  TierSchedule,
  TierConfig,
  OrgPollingInfo,
  ManualSyncCheck,
} from './types.js';

export { DEFAULT_TIER_SCHEDULES } from './types.js';

// Scheduler
export { createScheduler, type Scheduler } from './scheduler.js';

// Tier configuration
export {
  createTierManager,
  type TierManager,
  getNextPollTime,
  formatPollSchedule,
} from './tier-config.js';
