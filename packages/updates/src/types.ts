/**
 * Types for the Updates system (Changelog + Banners)
 */

// ============================================================================
// Changelog Types
// ============================================================================

/**
 * Tag for categorizing changelog entries
 */
export interface ChangelogTag {
  id: string;
  name: string;
  color: string;
}

/**
 * Single changelog entry
 */
export interface ChangelogEntry {
  id: string;
  title: string;
  content: string;
  tags: ChangelogTag[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Whether the entry is a draft */
  isDraft?: boolean;
  /** Optional image URL */
  imageUrl?: string;
  /** Optional link to learn more */
  learnMoreUrl?: string;
}

/**
 * Input for creating a changelog entry
 */
export interface CreateChangelogInput {
  title: string;
  content: string;
  tagIds?: string[];
  publishedAt?: string | null;
  isDraft?: boolean;
  imageUrl?: string;
  learnMoreUrl?: string;
}

/**
 * Input for updating a changelog entry
 */
export interface UpdateChangelogInput {
  title?: string;
  content?: string;
  tagIds?: string[];
  publishedAt?: string | null;
  isDraft?: boolean;
  imageUrl?: string;
  learnMoreUrl?: string;
}

// ============================================================================
// Banner Types
// ============================================================================

/**
 * Banner display type
 */
export type BannerType = 'error' | 'warning' | 'info' | 'success';

/**
 * Targeting rules for banner visibility
 */
export interface BannerTargeting {
  /** Show only to specific plans */
  plans?: string[];
  /** Show only to specific organization IDs */
  organizationIds?: string[];
  /** Show only to users with specific integrations */
  integrations?: string[];
  /** Show only to users created after this date */
  userCreatedAfter?: string;
  /** Show only to users created before this date */
  userCreatedBefore?: string;
  /** Exclude specific organization IDs */
  excludeOrganizationIds?: string[];
  /** Custom metadata key-value matches */
  metadata?: Record<string, string | number | boolean>;
}

/**
 * Banner announcement
 */
export interface Banner {
  id: string;
  type: BannerType;
  message: string;
  /** Optional link URL */
  linkUrl?: string;
  /** Optional link text */
  linkText?: string;
  /** Whether the banner can be dismissed */
  dismissible: boolean;
  /** Start showing at this time */
  startsAt?: string | null;
  /** Stop showing at this time */
  endsAt?: string | null;
  /** Targeting rules */
  targeting?: BannerTargeting;
  /** Whether the banner is active */
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Input for creating a banner
 */
export interface CreateBannerInput {
  type: BannerType;
  message: string;
  linkUrl?: string;
  linkText?: string;
  dismissible?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  targeting?: BannerTargeting;
  isActive?: boolean;
}

/**
 * Input for updating a banner
 */
export interface UpdateBannerInput {
  type?: BannerType;
  message?: string;
  linkUrl?: string;
  linkText?: string;
  dismissible?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  targeting?: BannerTargeting;
  isActive?: boolean;
}

// ============================================================================
// User State Types
// ============================================================================

/**
 * Tracking data for user's changelog views
 */
export interface ChangelogUserState {
  /** ID of the last viewed changelog entry */
  lastViewedId?: string;
  /** Timestamp of when changelog was last viewed */
  lastViewedAt?: string;
  /** Number of unread entries */
  unreadCount: number;
}

/**
 * List of dismissed banner IDs for a user
 */
export type DismissedBanners = string[];

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Response for listing changelog entries
 */
export interface ChangelogListResponse {
  entries: ChangelogEntry[];
  total: number;
  hasMore: boolean;
  cursor?: string;
}

/**
 * Response for listing banners
 */
export interface BannerListResponse {
  banners: Banner[];
}

/**
 * Context for evaluating targeting rules
 */
export interface TargetingContext {
  userId?: string;
  organizationId?: string;
  plan?: string;
  integrations?: string[];
  userCreatedAt?: string;
  metadata?: Record<string, string | number | boolean>;
}

// ============================================================================
// Default Values
// ============================================================================

/**
 * Default changelog tags
 */
export const DEFAULT_CHANGELOG_TAGS: ChangelogTag[] = [
  { id: 'new', name: 'New', color: '#22c55e' },
  { id: 'improved', name: 'Improved', color: '#3b82f6' },
  { id: 'fixed', name: 'Fixed', color: '#f59e0b' },
  { id: 'breaking', name: 'Breaking', color: '#ef4444' },
];

/**
 * Banner type colors (for UI display)
 */
export const BANNER_TYPE_COLORS: Record<BannerType, { bg: string; border: string; text: string }> = {
  error: { bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
  warning: { bg: '#fffbeb', border: '#fde68a', text: '#92400e' },
  info: { bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af' },
  success: { bg: '#f0fdf4', border: '#bbf7d0', text: '#166534' },
};

/**
 * Dark mode banner type colors
 */
export const BANNER_TYPE_COLORS_DARK: Record<BannerType, { bg: string; border: string; text: string }> = {
  error: { bg: '#450a0a', border: '#7f1d1d', text: '#fecaca' },
  warning: { bg: '#451a03', border: '#78350f', text: '#fde68a' },
  info: { bg: '#1e3a5f', border: '#1e40af', text: '#bfdbfe' },
  success: { bg: '#052e16', border: '#166534', text: '#bbf7d0' },
};
