/**
 * Targeting Rules Evaluation
 *
 * Determines whether a banner should be shown to a user
 * based on targeting criteria.
 */

import type { Banner, BannerTargeting, TargetingContext } from './types.js';

/**
 * Check if a banner should be shown based on time constraints
 */
export function isWithinTimeWindow(banner: Banner, now = new Date()): boolean {
  if (banner.startsAt) {
    const startsAt = new Date(banner.startsAt);
    if (now < startsAt) return false;
  }

  if (banner.endsAt) {
    const endsAt = new Date(banner.endsAt);
    if (now > endsAt) return false;
  }

  return true;
}

/**
 * Evaluate targeting rules against a context
 */
export function evaluateTargeting(
  targeting: BannerTargeting | undefined,
  context: TargetingContext
): boolean {
  // No targeting = show to everyone
  if (!targeting) return true;

  // Plan targeting
  if (targeting.plans && targeting.plans.length > 0) {
    if (!context.plan || !targeting.plans.includes(context.plan)) {
      return false;
    }
  }

  // Organization ID targeting
  if (targeting.organizationIds && targeting.organizationIds.length > 0) {
    if (!context.organizationId || !targeting.organizationIds.includes(context.organizationId)) {
      return false;
    }
  }

  // Organization ID exclusion
  if (targeting.excludeOrganizationIds && targeting.excludeOrganizationIds.length > 0) {
    if (context.organizationId && targeting.excludeOrganizationIds.includes(context.organizationId)) {
      return false;
    }
  }

  // Integration targeting (user must have at least one of the specified integrations)
  if (targeting.integrations && targeting.integrations.length > 0) {
    if (!context.integrations || !targeting.integrations.some(i => context.integrations!.includes(i))) {
      return false;
    }
  }

  // User created after
  if (targeting.userCreatedAfter && context.userCreatedAt) {
    const threshold = new Date(targeting.userCreatedAfter);
    const userCreated = new Date(context.userCreatedAt);
    if (userCreated < threshold) {
      return false;
    }
  }

  // User created before
  if (targeting.userCreatedBefore && context.userCreatedAt) {
    const threshold = new Date(targeting.userCreatedBefore);
    const userCreated = new Date(context.userCreatedAt);
    if (userCreated > threshold) {
      return false;
    }
  }

  // Custom metadata matching
  if (targeting.metadata && context.metadata) {
    for (const [key, value] of Object.entries(targeting.metadata)) {
      if (context.metadata[key] !== value) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Filter banners based on targeting and time constraints
 */
export function filterBanners(
  banners: Banner[],
  context: TargetingContext,
  dismissedIds: string[] = [],
  now = new Date()
): Banner[] {
  return banners.filter(banner => {
    // Must be active
    if (!banner.isActive) return false;

    // Check time window
    if (!isWithinTimeWindow(banner, now)) return false;

    // Check if dismissed (only for dismissible banners)
    if (banner.dismissible && dismissedIds.includes(banner.id)) return false;

    // Check targeting rules
    if (!evaluateTargeting(banner.targeting, context)) return false;

    return true;
  });
}

/**
 * Sort banners by priority (errors first, then warnings, etc.)
 */
export function sortBannersByPriority(banners: Banner[]): Banner[] {
  const priority: Record<string, number> = {
    error: 0,
    warning: 1,
    info: 2,
    success: 3,
  };

  return [...banners].sort((a, b) => {
    return (priority[a.type] ?? 99) - (priority[b.type] ?? 99);
  });
}

/**
 * Build targeting summary for display
 */
export function buildTargetingSummary(targeting: BannerTargeting | undefined): string {
  if (!targeting) return 'All users';

  const parts: string[] = [];

  if (targeting.plans?.length) {
    parts.push(`Plans: ${targeting.plans.join(', ')}`);
  }

  if (targeting.organizationIds?.length) {
    parts.push(`${targeting.organizationIds.length} specific org(s)`);
  }

  if (targeting.excludeOrganizationIds?.length) {
    parts.push(`Excluding ${targeting.excludeOrganizationIds.length} org(s)`);
  }

  if (targeting.integrations?.length) {
    parts.push(`With: ${targeting.integrations.join(', ')}`);
  }

  if (targeting.userCreatedAfter) {
    parts.push(`New users (after ${targeting.userCreatedAfter})`);
  }

  if (targeting.userCreatedBefore) {
    parts.push(`Old users (before ${targeting.userCreatedBefore})`);
  }

  if (targeting.metadata && Object.keys(targeting.metadata).length) {
    parts.push(`${Object.keys(targeting.metadata).length} metadata rule(s)`);
  }

  return parts.length > 0 ? parts.join(' • ') : 'All users';
}
