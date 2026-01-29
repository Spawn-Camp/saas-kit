/**
 * Utility functions for the blog system
 */

/**
 * Format a date string for display
 *
 * Handles timezone issues with date-only strings by parsing manually
 * to treat the date as local time.
 *
 * @param dateStr - Date string in YYYY-MM-DD format or ISO format
 * @param options - Intl.DateTimeFormat options
 * @returns Formatted date string
 *
 * @example
 * ```typescript
 * formatBlogDate('2024-01-15'); // "January 15, 2024"
 * formatBlogDate('2024-01-15', { month: 'short' }); // "Jan 15, 2024"
 * ```
 */
export function formatBlogDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }
): string {
  if (!dateStr) return '';

  try {
    // Parse YYYY-MM-DD format manually to avoid timezone issues
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [, year, month, day] = match;
      // Create date using local timezone (months are 0-indexed)
      const date = new Date(
        parseInt(year),
        parseInt(month) - 1,
        parseInt(day)
      );
      return date.toLocaleDateString('en-US', options);
    }

    // Fall back to Date parsing for other formats
    return new Date(dateStr).toLocaleDateString('en-US', options);
  } catch {
    return dateStr;
  }
}

/**
 * Generate a URL-safe slug from text
 *
 * @param text - Text to convert to slug
 * @returns URL-safe slug
 *
 * @example
 * ```typescript
 * slugify('Hello World!'); // "hello-world"
 * slugify('My First Blog Post'); // "my-first-blog-post"
 * ```
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

/**
 * Generate frontmatter string from metadata object
 *
 * @param meta - Metadata object
 * @returns YAML frontmatter string
 */
export function generateFrontmatter(meta: {
  title?: string;
  slug?: string;
  date?: string;
  description?: string;
  tags?: string[];
  canonical?: string;
  headerImage?: string;
}): string {
  const lines = ['---'];

  if (meta.title) lines.push(`title: "${meta.title}"`);
  if (meta.slug) lines.push(`slug: ${meta.slug}`);
  if (meta.date) lines.push(`date: ${meta.date}`);
  if (meta.description) lines.push(`description: "${meta.description}"`);
  if (meta.tags && meta.tags.length > 0) {
    lines.push(`tags: [${meta.tags.map((t) => `"${t}"`).join(', ')}]`);
  }
  if (meta.canonical) lines.push(`canonical: ${meta.canonical}`);
  if (meta.headerImage) lines.push(`headerImage: ${meta.headerImage}`);

  lines.push('---');
  return lines.join('\n');
}

/**
 * Generate full markdown content from metadata and body
 *
 * @param meta - Frontmatter metadata
 * @param body - Markdown body content
 * @returns Full markdown content with frontmatter
 */
export function generateMarkdownContent(
  meta: Parameters<typeof generateFrontmatter>[0],
  body: string
): string {
  const frontmatter = generateFrontmatter(meta);
  return `${frontmatter}\n\n${body || ''}`;
}

/**
 * Truncate text to a maximum length, preserving word boundaries
 *
 * @param text - Text to truncate
 * @param maxLength - Maximum length
 * @param suffix - Suffix to add when truncated (default: '...')
 * @returns Truncated text
 */
export function truncateText(
  text: string,
  maxLength: number,
  suffix = '...'
): string {
  if (text.length <= maxLength) return text;

  const truncated = text.slice(0, maxLength - suffix.length);
  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > maxLength * 0.5) {
    return truncated.slice(0, lastSpace) + suffix;
  }

  return truncated + suffix;
}
