/**
 * Banners Hook
 *
 * React hook for managing banner state with targeting.
 */

import { useState, useCallback, useMemo } from 'react';
import type { Banner, TargetingContext } from '../types.js';
import { filterBanners, sortBannersByPriority } from '../targeting.js';

export interface UseBannersOptions {
  /** All available banners */
  banners: Banner[];
  /** Targeting context for filtering */
  context: TargetingContext;
  /** Initial list of dismissed banner IDs */
  initialDismissed?: string[];
  /** Called when a banner is dismissed */
  onDismiss?: (bannerId: string) => void;
  /** Storage key for persisting dismissed banners */
  storageKey?: string;
}

export interface UseBannersResult {
  /** Visible banners after filtering */
  visibleBanners: Banner[];
  /** IDs of dismissed banners */
  dismissedIds: string[];
  /** Dismiss a banner */
  dismiss: (bannerId: string) => void;
  /** Clear all dismissed banners */
  clearDismissed: () => void;
  /** Check if a specific banner is dismissed */
  isDismissed: (bannerId: string) => boolean;
}

/**
 * Load dismissed banners from storage
 */
function loadDismissed(storageKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/**
 * Save dismissed banners to storage
 */
function saveDismissed(storageKey: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Hook for managing banner visibility with targeting and dismissal
 */
export function useBanners({
  banners,
  context,
  initialDismissed,
  onDismiss,
  storageKey = 'dismissed-banners',
}: UseBannersOptions): UseBannersResult {
  // Initialize dismissed list
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    if (initialDismissed) return initialDismissed;
    return loadDismissed(storageKey);
  });

  // Filter banners based on targeting, time, and dismissal
  const visibleBanners = useMemo(() => {
    const filtered = filterBanners(banners, context, dismissedIds);
    return sortBannersByPriority(filtered);
  }, [banners, context, dismissedIds]);

  // Dismiss a banner
  const dismiss = useCallback(
    (bannerId: string) => {
      setDismissedIds((prev) => {
        if (prev.includes(bannerId)) return prev;
        const next = [...prev, bannerId];
        saveDismissed(storageKey, next);
        return next;
      });
      onDismiss?.(bannerId);
    },
    [storageKey, onDismiss]
  );

  // Clear all dismissed
  const clearDismissed = useCallback(() => {
    setDismissedIds([]);
    saveDismissed(storageKey, []);
  }, [storageKey]);

  // Check if dismissed
  const isDismissed = useCallback(
    (bannerId: string) => dismissedIds.includes(bannerId),
    [dismissedIds]
  );

  return {
    visibleBanners,
    dismissedIds,
    dismiss,
    clearDismissed,
    isDismissed,
  };
}
