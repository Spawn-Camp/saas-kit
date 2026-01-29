/**
 * @spawncamp/updates - Changelog and announcements system
 *
 * Features:
 * - Changelog entries with tags and scheduling
 * - Banners with targeting rules
 * - Time-based visibility
 * - User state tracking (unread count, dismissed banners)
 *
 * @example Basic changelog usage
 * ```typescript
 * import { filterPublished, sortByDate, countUnread } from '@spawncamp/updates';
 *
 * // Get published entries sorted by date
 * const published = sortByDate(filterPublished(entries));
 *
 * // Count unread for a user
 * const unread = countUnread(entries, user.lastViewedAt);
 * ```
 *
 * @example Banner targeting
 * ```typescript
 * import { filterBanners } from '@spawncamp/updates';
 *
 * const context = {
 *   userId: user.id,
 *   organizationId: user.orgId,
 *   plan: 'pro',
 *   integrations: ['discord', 'github'],
 * };
 *
 * const visibleBanners = filterBanners(allBanners, context, dismissedIds);
 * ```
 */

// Types
export type {
  ChangelogTag,
  ChangelogEntry,
  CreateChangelogInput,
  UpdateChangelogInput,
  BannerType,
  BannerTargeting,
  Banner,
  CreateBannerInput,
  UpdateBannerInput,
  ChangelogUserState,
  DismissedBanners,
  ChangelogListResponse,
  BannerListResponse,
  TargetingContext,
} from './types.js';

export {
  DEFAULT_CHANGELOG_TAGS,
  BANNER_TYPE_COLORS,
  BANNER_TYPE_COLORS_DARK,
} from './types.js';

// Targeting
export {
  isWithinTimeWindow,
  evaluateTargeting,
  filterBanners,
  sortBannersByPriority,
  buildTargetingSummary,
} from './targeting.js';

// Changelog utilities
export {
  isPublished,
  filterPublished,
  sortByDate,
  filterByTag,
  countUnread,
  getLatestEntry,
  groupByMonth,
  formatMonthKey,
  calculateUserState,
  getUniqueTags,
  searchEntries,
  truncateContent,
  stripMarkdown,
} from './changelog.js';
