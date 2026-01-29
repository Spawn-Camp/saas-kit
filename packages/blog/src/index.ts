/**
 * @spawncamp/blog - Lightweight blog system
 *
 * A configurable blog system with:
 * - API-first loading with optional local file fallback
 * - Markdown with frontmatter support
 * - Built-in caching
 * - React components and hooks
 * - Express API routes (optional)
 *
 * @example
 * ```typescript
 * import { createBlogLoader } from '@spawncamp/blog';
 *
 * const blog = createBlogLoader({
 *   apiBaseUrl: 'https://api.example.com/api/blog',
 *   publicUrl: 'https://example.com',
 *   siteName: 'My Blog',
 *   siteDescription: 'Thoughts and ideas',
 *   author: { name: 'Jane Doe', title: 'Founder' }
 * });
 *
 * const posts = await blog.getBlogPosts();
 * const post = await blog.loadBlogPost('my-first-post');
 * ```
 */

// Types
export type {
  BlogPost,
  BlogPostWithContent,
  BlogConfig,
  BlogLoader,
  Frontmatter,
} from './types.js';

// Loader
export {
  createBlogLoader,
  createBlogLoaderWithFallback,
  parseFrontmatter,
  extractSlugFromFilename,
  extractDateFromFilename,
} from './loader.js';

// Utilities
export { formatBlogDate } from './utils.js';
