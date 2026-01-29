/**
 * Background jobs package types
 */

/**
 * Job handler function
 */
export type JobHandler = () => Promise<void>;

/**
 * Job definition
 */
export interface JobDefinition {
  /** Unique job name/identifier */
  name: string;

  /** Cron schedule expression (e.g., "0 * * * *" for hourly) */
  schedule: string;

  /** Job handler function */
  handler: JobHandler;

  /** Human-readable description */
  description?: string;

  /** Startup delay in ms (for staggering) */
  startupDelay?: number;

  /** Whether job is enabled (default: true) */
  enabled?: boolean;
}

/**
 * Job status
 */
export interface JobStatus {
  /** Job name */
  name: string;

  /** Whether job is currently running */
  running: boolean;

  /** Last run timestamp */
  lastRun?: Date;

  /** Last run duration in ms */
  lastDuration?: number;

  /** Last error message if failed */
  lastError?: string;

  /** Run count since scheduler start */
  runCount: number;
}

/**
 * Scheduler configuration
 */
export interface SchedulerConfig {
  /** Whether to start jobs immediately (default: true) */
  autoStart?: boolean;

  /** Global startup delay before registering jobs (default: 0) */
  startupDelay?: number;

  /** Whether to log job execution (default: true) */
  logging?: boolean;

  /** Custom logger function */
  logger?: (message: string) => void;

  /** Track memory usage (default: false) */
  trackMemory?: boolean;
}

/**
 * Manual trigger result
 */
export interface TriggerResult {
  success: boolean;
  message: string;
  duration?: number;
  error?: string;
  data?: unknown;
}

/**
 * Tier schedule configuration
 */
export interface TierSchedule {
  /** Number of polls per day */
  pollsPerDay: number;

  /** Hours to poll (UTC) */
  pollHours: number[];

  /** Manual sync limit per day (-1 for unlimited) */
  manualSyncLimit: number;

  /** AI budget in cents per month */
  aiBudgetCents?: number;
}

/**
 * Tier configuration map
 */
export type TierConfig = Record<string, TierSchedule>;

/**
 * Default tier schedules
 */
export const DEFAULT_TIER_SCHEDULES: TierConfig = {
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

/**
 * Organization polling info
 */
export interface OrgPollingInfo {
  id: string;
  name: string;
  tier: string;
  lastPollAt?: Date;
  pollTimezone?: string;
}

/**
 * Manual sync check result
 */
export interface ManualSyncCheck {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetsAt: Date;
  tier: string;
  isUnlimited: boolean;
  pollsPerDay: number;
}
