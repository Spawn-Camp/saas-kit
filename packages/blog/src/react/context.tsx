/**
 * React context for the blog system
 */

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createBlogLoader, createBlogLoaderWithFallback } from '../loader.js';
import type { BlogConfig, BlogLoader } from '../types.js';

/**
 * Blog context value
 */
interface BlogContextValue {
  loader: BlogLoader;
  config: BlogConfig;
}

const BlogContext = createContext<BlogContextValue | null>(null);

/**
 * Props for BlogProvider
 */
export interface BlogProviderProps {
  /** Blog configuration */
  config: BlogConfig;

  /** Optional: Vite blog modules for local file fallback */
  blogModules?: Record<string, () => Promise<string>>;

  /** Children */
  children: ReactNode;
}

/**
 * Provider component for the blog system
 *
 * Wrap your app (or blog section) with this provider to enable
 * blog hooks like useBlog, useBlogPosts, etc.
 *
 * @example
 * ```tsx
 * import { BlogProvider } from '@spawncamp/blog/react';
 *
 * const blogConfig = {
 *   apiBaseUrl: 'https://api.example.com/api/blog',
 *   publicUrl: 'https://example.com',
 *   siteName: 'My Blog',
 *   siteDescription: 'Thoughts and ideas',
 *   author: { name: 'Jane Doe', title: 'Founder' }
 * };
 *
 * function App() {
 *   return (
 *     <BlogProvider config={blogConfig}>
 *       <Blog />
 *     </BlogProvider>
 *   );
 * }
 * ```
 *
 * @example With local file fallback (Vite)
 * ```tsx
 * const blogModules = import.meta.glob('/blog/*.md', { query: '?raw', import: 'default' });
 *
 * function App() {
 *   return (
 *     <BlogProvider config={blogConfig} blogModules={blogModules}>
 *       <Blog />
 *     </BlogProvider>
 *   );
 * }
 * ```
 */
export function BlogProvider({
  config,
  blogModules,
  children,
}: BlogProviderProps) {
  const loader = useMemo(() => {
    if (blogModules) {
      return createBlogLoaderWithFallback(config, blogModules);
    }
    return createBlogLoader(config);
  }, [config, blogModules]);

  const value = useMemo(
    () => ({
      loader,
      config,
    }),
    [loader, config]
  );

  return <BlogContext.Provider value={value}>{children}</BlogContext.Provider>;
}

/**
 * Hook to access the blog context
 *
 * Must be used within a BlogProvider.
 *
 * @returns Blog context value with loader and config
 * @throws Error if used outside BlogProvider
 *
 * @example
 * ```tsx
 * function BlogList() {
 *   const { loader, config } = useBlogContext();
 *   // Use loader.getBlogPosts(), etc.
 * }
 * ```
 */
export function useBlogContext(): BlogContextValue {
  const context = useContext(BlogContext);
  if (!context) {
    throw new Error('useBlogContext must be used within a BlogProvider');
  }
  return context;
}

/**
 * Hook to access just the blog loader
 *
 * Convenience wrapper around useBlogContext.
 *
 * @returns Blog loader instance
 *
 * @example
 * ```tsx
 * function BlogList() {
 *   const blog = useBlog();
 *   const posts = await blog.getBlogPosts();
 * }
 * ```
 */
export function useBlog(): BlogLoader {
  return useBlogContext().loader;
}

/**
 * Hook to access just the blog config
 *
 * Convenience wrapper around useBlogContext.
 *
 * @returns Blog configuration
 *
 * @example
 * ```tsx
 * function BlogHeader() {
 *   const config = useBlogConfig();
 *   return <h1>{config.siteName} Blog</h1>;
 * }
 * ```
 */
export function useBlogConfig(): BlogConfig {
  return useBlogContext().config;
}
