/**
 * Changelog Hook
 *
 * React hook for managing changelog state.
 */

import { useState, useCallback, useMemo } from 'react';
import type { ChangelogEntry, ChangelogUserState } from '../types.js';
import { filterPublished, sortByDate, countUnread } from '../changelog.js';

export interface UseChangelogOptions {
  /** All changelog entries */
  entries: ChangelogEntry[];
  /** Initial last viewed timestamp */
  initialLastViewedAt?: string;
  /** Called when last viewed changes */
  onMarkViewed?: (timestamp: string) => void;
}

export interface UseChangelogResult {
  /** Published entries sorted by date */
  publishedEntries: ChangelogEntry[];
  /** Number of unread entries */
  unreadCount: number;
  /** Whether modal is open */
  isOpen: boolean;
  /** Open the changelog modal */
  open: () => void;
  /** Close the changelog modal */
  close: () => void;
  /** Mark all as read */
  markAllRead: () => void;
  /** User state object */
  userState: ChangelogUserState;
}

/**
 * Hook for managing changelog display and unread tracking
 */
export function useChangelog({
  entries,
  initialLastViewedAt,
  onMarkViewed,
}: UseChangelogOptions): UseChangelogResult {
  const [isOpen, setIsOpen] = useState(false);
  const [lastViewedAt, setLastViewedAt] = useState<string | undefined>(initialLastViewedAt);

  // Filter and sort entries
  const publishedEntries = useMemo(
    () => sortByDate(filterPublished(entries)),
    [entries]
  );

  // Calculate unread count
  const unreadCount = useMemo(
    () => countUnread(entries, lastViewedAt),
    [entries, lastViewedAt]
  );

  // Open modal
  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  // Close modal and mark as read
  const close = useCallback(() => {
    setIsOpen(false);
    // Mark as read when closing
    if (publishedEntries.length > 0) {
      const now = new Date().toISOString();
      setLastViewedAt(now);
      onMarkViewed?.(now);
    }
  }, [publishedEntries, onMarkViewed]);

  // Mark all as read without opening
  const markAllRead = useCallback(() => {
    const now = new Date().toISOString();
    setLastViewedAt(now);
    onMarkViewed?.(now);
  }, [onMarkViewed]);

  // Build user state
  const userState: ChangelogUserState = useMemo(
    () => ({
      lastViewedAt,
      unreadCount,
    }),
    [lastViewedAt, unreadCount]
  );

  return {
    publishedEntries,
    unreadCount,
    isOpen,
    open,
    close,
    markAllRead,
    userState,
  };
}
