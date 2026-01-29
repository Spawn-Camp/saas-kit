/**
 * Changelog Utilities
 *
 * Helper functions for working with changelog entries.
 */

import type { ChangelogEntry, ChangelogTag, ChangelogUserState } from './types.js';

/**
 * Check if a changelog entry is published
 */
export function isPublished(entry: ChangelogEntry): boolean {
  if (entry.isDraft) return false;
  if (!entry.publishedAt) return false;
  return new Date(entry.publishedAt) <= new Date();
}

/**
 * Filter to only published entries
 */
export function filterPublished(entries: ChangelogEntry[]): ChangelogEntry[] {
  return entries.filter(isPublished);
}

/**
 * Sort entries by published date (newest first)
 */
export function sortByDate(entries: ChangelogEntry[], order: 'asc' | 'desc' = 'desc'): ChangelogEntry[] {
  return [...entries].sort((a, b) => {
    const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
}

/**
 * Filter entries by tag
 */
export function filterByTag(entries: ChangelogEntry[], tagId: string): ChangelogEntry[] {
  return entries.filter(entry => entry.tags.some(tag => tag.id === tagId));
}

/**
 * Count unread entries since last viewed
 */
export function countUnread(
  entries: ChangelogEntry[],
  lastViewedAt: string | undefined
): number {
  if (!lastViewedAt) {
    // Never viewed - all published entries are unread
    return filterPublished(entries).length;
  }

  const lastViewed = new Date(lastViewedAt);
  return filterPublished(entries).filter(entry => {
    const publishedAt = entry.publishedAt ? new Date(entry.publishedAt) : null;
    return publishedAt && publishedAt > lastViewed;
  }).length;
}

/**
 * Get the most recent entry
 */
export function getLatestEntry(entries: ChangelogEntry[]): ChangelogEntry | null {
  const published = filterPublished(entries);
  if (published.length === 0) return null;
  return sortByDate(published)[0];
}

/**
 * Group entries by month/year for display
 */
export function groupByMonth(entries: ChangelogEntry[]): Map<string, ChangelogEntry[]> {
  const groups = new Map<string, ChangelogEntry[]>();

  for (const entry of entries) {
    if (!entry.publishedAt) continue;

    const date = new Date(entry.publishedAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(entry);
  }

  return groups;
}

/**
 * Format month key to display string
 */
export function formatMonthKey(key: string): string {
  const [year, month] = key.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Calculate changelog user state
 */
export function calculateUserState(
  entries: ChangelogEntry[],
  lastViewedId?: string,
  lastViewedAt?: string
): ChangelogUserState {
  return {
    lastViewedId,
    lastViewedAt,
    unreadCount: countUnread(entries, lastViewedAt),
  };
}

/**
 * Get unique tags from entries
 */
export function getUniqueTags(entries: ChangelogEntry[]): ChangelogTag[] {
  const tagMap = new Map<string, ChangelogTag>();

  for (const entry of entries) {
    for (const tag of entry.tags) {
      if (!tagMap.has(tag.id)) {
        tagMap.set(tag.id, tag);
      }
    }
  }

  return Array.from(tagMap.values());
}

/**
 * Search entries by title and content
 */
export function searchEntries(entries: ChangelogEntry[], query: string): ChangelogEntry[] {
  const lowerQuery = query.toLowerCase();
  return entries.filter(entry =>
    entry.title.toLowerCase().includes(lowerQuery) ||
    entry.content.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Truncate content for preview
 */
export function truncateContent(content: string, maxLength = 200): string {
  if (content.length <= maxLength) return content;

  // Try to break at word boundary
  const truncated = content.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > maxLength * 0.7) {
    return truncated.slice(0, lastSpace) + '...';
  }

  return truncated + '...';
}

/**
 * Strip markdown from content for plain text preview
 */
export function stripMarkdown(content: string): string {
  return content
    // Remove headers
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold/italic
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    // Remove links but keep text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove images
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    // Remove blockquotes
    .replace(/^>\s+/gm, '')
    // Remove horizontal rules
    .replace(/^---+$/gm, '')
    // Remove list markers
    .replace(/^[\s]*[-*+]\s+/gm, '')
    .replace(/^[\s]*\d+\.\s+/gm, '')
    // Collapse whitespace
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
