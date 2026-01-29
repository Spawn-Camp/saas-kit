/**
 * React components and hooks for @spawncamp/blog
 *
 * @example
 * ```tsx
 * import { BlogProvider, useBlogPosts, useBlogPost } from '@spawncamp/blog/react';
 *
 * const config = {
 *   apiBaseUrl: '/api/blog',
 *   publicUrl: 'https://example.com',
 *   siteName: 'My Blog',
 *   siteDescription: 'Thoughts and ideas',
 *   author: { name: 'Jane Doe' }
 * };
 *
 * function App() {
 *   return (
 *     <BlogProvider config={config}>
 *       <BlogList />
 *     </BlogProvider>
 *   );
 * }
 *
 * function BlogList() {
 *   const { posts, loading } = useBlogPosts();
 *   if (loading) return <div>Loading...</div>;
 *   return posts.map(p => <div key={p.slug}>{p.title}</div>);
 * }
 * ```
 */

// Context and provider
export {
  BlogProvider,
  useBlogContext,
  useBlog,
  useBlogConfig,
  type BlogProviderProps,
} from './context.js';

// Hooks
export {
  useBlogPosts,
  useBlogPost,
  useBlogPostsByTag,
  useBlogTags,
  useBlogRouter,
} from './hooks.js';

// Re-export types for convenience
export type {
  BlogPost,
  BlogPostWithContent,
  BlogConfig,
  BlogLoader,
} from '../types.js';

// Re-export utilities
export { formatBlogDate } from '../utils.js';
