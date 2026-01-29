/**
 * Tier-based polling configuration
 *
 * Provides utilities for:
 * - Looking up tier schedules
 * - Checking if orgs should be polled
 * - Manual sync limiting
 *
 * Database integration should be implemented in your app.
 * This module provides the core logic and types.
 */

import type {
  TierSchedule,
  TierConfig,
  ManualSyncCheck,
  OrgPollingInfo,
} from './types.js';
import { DEFAULT_TIER_SCHEDULES } from './types.js';

/**
 * Create tier configuration manager
 */
export function createTierManager(options: {
  /** Custom tier schedules (merged with defaults) */
  customSchedules?: TierConfig;

  /** Cache TTL in ms (default: 5 minutes) */
  cacheTtl?: number;

  /** Async function to load schedules from database */
  loadFromDb?: () => Promise<TierConfig | null>;
} = {}) {
  const {
    customSchedules = {},
    cacheTtl = 5 * 60 * 1000,
    loadFromDb,
  } = options;

  // Merge custom schedules with defaults
  const baseSchedules: TierConfig = {
    ...DEFAULT_TIER_SCHEDULES,
    ...customSchedules,
  };

  // Cache for DB-loaded schedules
  let cachedSchedules: TierConfig | null = null;
  let cacheTimestamp = 0;

  /**
   * Get schedule for a tier
   */
  async function getTierSchedule(tier: string): Promise<TierSchedule> {
    // Try to load from DB if configured
    if (loadFromDb) {
      const now = Date.now();
      if (!cachedSchedules || now - cacheTimestamp > cacheTtl) {
        try {
          const dbSchedules = await loadFromDb();
          if (dbSchedules) {
            cachedSchedules = dbSchedules;
            cacheTimestamp = now;
          }
        } catch (error) {
          console.error('[TierConfig] Failed to load from DB:', error);
        }
      }

      // Check cached DB schedules first
      if (cachedSchedules?.[tier]) {
        return cachedSchedules[tier];
      }
    }

    // Fall back to base schedules
    return baseSchedules[tier] || baseSchedules.free || DEFAULT_TIER_SCHEDULES.free;
  }

  /**
   * Get schedule synchronously (uses cache/defaults only)
   */
  function getTierScheduleSync(tier: string): TierSchedule {
    if (cachedSchedules?.[tier]) {
      return cachedSchedules[tier];
    }
    return baseSchedules[tier] || baseSchedules.free || DEFAULT_TIER_SCHEDULES.free;
  }

  /**
   * Check if an org should be polled at the current hour
   */
  function shouldPollAtHour(
    tier: string,
    currentHour: number,
    lastPollAt?: Date
  ): boolean {
    const schedule = getTierScheduleSync(tier);
    const pollHours = schedule.pollHours;

    // Check if current hour is in poll schedule
    if (!pollHours.includes(currentHour)) {
      return false;
    }

    // Check if already polled this hour today
    if (lastPollAt) {
      const lastPollHour = lastPollAt.getUTCHours();
      const lastPollDate = lastPollAt.toDateString();
      const today = new Date().toDateString();

      if (lastPollDate === today && lastPollHour === currentHour) {
        return false;
      }
    }

    return true;
  }

  /**
   * Filter orgs that should be polled this hour
   */
  function filterOrgsDueForPolling(
    orgs: OrgPollingInfo[],
    currentHour: number
  ): OrgPollingInfo[] {
    return orgs.filter((org) =>
      shouldPollAtHour(org.tier, currentHour, org.lastPollAt)
    );
  }

  /**
   * Check if organization can perform manual sync
   */
  async function canManualSync(
    tier: string,
    currentSyncCount: number
  ): Promise<ManualSyncCheck> {
    const schedule = await getTierSchedule(tier);
    const limit = schedule.manualSyncLimit;
    const isUnlimited = limit === -1;

    // Calculate reset time (midnight UTC)
    const now = new Date();
    const resetsAt = new Date(now);
    resetsAt.setUTCHours(24, 0, 0, 0);

    if (isUnlimited) {
      return {
        allowed: true,
        remaining: Infinity,
        limit: -1,
        resetsAt,
        tier,
        isUnlimited: true,
        pollsPerDay: schedule.pollsPerDay,
      };
    }

    const remaining = Math.max(0, limit - currentSyncCount);

    return {
      allowed: remaining > 0,
      remaining,
      limit,
      resetsAt,
      tier,
      isUnlimited: false,
      pollsPerDay: schedule.pollsPerDay,
    };
  }

  /**
   * Get all tier schedules (for admin UI)
   */
  async function getAllSchedules(): Promise<TierConfig> {
    if (loadFromDb) {
      try {
        const dbSchedules = await loadFromDb();
        if (dbSchedules) {
          return { ...baseSchedules, ...dbSchedules };
        }
      } catch {
        // Fall through to base schedules
      }
    }
    return baseSchedules;
  }

  /**
   * Clear the schedule cache
   */
  function clearCache(): void {
    cachedSchedules = null;
    cacheTimestamp = 0;
  }

  return {
    getTierSchedule,
    getTierScheduleSync,
    shouldPollAtHour,
    filterOrgsDueForPolling,
    canManualSync,
    getAllSchedules,
    clearCache,
  };
}

export type TierManager = ReturnType<typeof createTierManager>;

/**
 * Utility: Get next poll time for a tier
 */
export function getNextPollTime(schedule: TierSchedule): Date {
  const now = new Date();
  const currentHour = now.getUTCHours();

  // Find next poll hour
  const sortedHours = [...schedule.pollHours].sort((a, b) => a - b);
  let nextHour = sortedHours.find((h) => h > currentHour);

  const result = new Date(now);

  if (nextHour !== undefined) {
    // Next poll is today
    result.setUTCHours(nextHour, 0, 0, 0);
  } else {
    // Next poll is tomorrow at first hour
    result.setUTCDate(result.getUTCDate() + 1);
    result.setUTCHours(sortedHours[0], 0, 0, 0);
  }

  return result;
}

/**
 * Utility: Format poll schedule for display
 */
export function formatPollSchedule(schedule: TierSchedule): string {
  const hours = schedule.pollHours
    .sort((a, b) => a - b)
    .map((h) => `${h}:00 UTC`)
    .join(', ');

  return `${schedule.pollsPerDay}x daily (${hours})`;
}
