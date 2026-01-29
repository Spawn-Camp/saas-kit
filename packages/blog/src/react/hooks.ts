/**
 * React hooks for the blog system
 */

import { useState, useEffect, useCallback } from 'react';
import { useBlog } from './context.js';
import type { BlogPost, BlogPostWithContent } from '../types.js';

/**
 * Hook to fetch all blog posts
 *
 * @returns Object with posts, loading state, error, and refetch function
 *
 * @example
 * ```tsx
 * function BlogList() {
 *   const { posts, loading, error, refetch } = useBlogPosts();
 *
 *   if (loading) return <div>Loading...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *
 *   return (
 *     <ul>
 *       {posts.map(post => (
 *         <li key={post.slug}>{post.title}</li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useBlogPosts() {
  const blog = useBlog();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await blog.getBlogPosts();
      setPosts(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch posts'));
    } finally {
      setLoading(false);
    }
  }, [blog]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  return { posts, loading, error, refetch: fetchPosts };
}

/**
 * Hook to fetch a single blog post by slug
 *
 * @param slug - Post slug to fetch
 * @returns Object with post, loading state, error, and refetch function
 *
 * @example
 * ```tsx
 * function BlogPost({ slug }: { slug: string }) {
 *   const { post, loading, error } = useBlogPost(slug);
 *
 *   if (loading) return <div>Loading...</div>;
 *   if (error) return <div>Error: {error.message}</div>;
 *   if (!post) return <div>Post not found</div>;
 *
 *   return (
 *     <article>
 *       <h1>{post.title}</h1>
 *       <div>{post.content}</div>
 *     </article>
 *   );
 * }
 * ```
 */
export function useBlogPost(slug: string | null) {
  const blog = useBlog();
  const [post, setPost] = useState<BlogPostWithContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchPost = useCallback(async () => {
    if (!slug) {
      setPost(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await blog.loadBlogPost(slug);
      setPost(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch post'));
    } finally {
      setLoading(false);
    }
  }, [blog, slug]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  return { post, loading, error, refetch: fetchPost };
}

/**
 * Hook to fetch posts by tag
 *
 * @param tag - Tag to filter by
 * @returns Object with posts, loading state, error, and refetch function
 *
 * @example
 * ```tsx
 * function TaggedPosts({ tag }: { tag: string }) {
 *   const { posts, loading } = useBlogPostsByTag(tag);
 *   // ...
 * }
 * ```
 */
export function useBlogPostsByTag(tag: string | null) {
  const blog = useBlog();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchPosts = useCallback(async () => {
    if (!tag) {
      setPosts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await blog.getBlogPostsByTag(tag);
      setPosts(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch posts'));
    } finally {
      setLoading(false);
    }
  }, [blog, tag]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  return { posts, loading, error, refetch: fetchPosts };
}

/**
 * Hook to fetch all unique tags
 *
 * @returns Object with tags, loading state, error, and refetch function
 *
 * @example
 * ```tsx
 * function TagCloud() {
 *   const { tags, loading } = useBlogTags();
 *   // ...
 * }
 * ```
 */
export function useBlogTags() {
  const blog = useBlog();
  const [tags, setTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchTags = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await blog.getAllTags();
      setTags(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch tags'));
    } finally {
      setLoading(false);
    }
  }, [blog]);

  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  return { tags, loading, error, refetch: fetchTags };
}

/**
 * Hook for URL-based blog routing (client-side)
 *
 * Manages the current slug based on URL path and handles navigation.
 *
 * @param basePath - Base path for the blog (default: '/blog')
 * @returns Object with currentSlug, navigateToPost, and navigateToIndex
 *
 * @example
 * ```tsx
 * function Blog() {
 *   const { currentSlug, navigateToPost, navigateToIndex } = useBlogRouter('/blog');
 *   const { posts } = useBlogPosts();
 *   const { post } = useBlogPost(currentSlug);
 *
 *   if (currentSlug && post) {
 *     return <article>{post.content}</article>;
 *   }
 *
 *   return (
 *     <ul>
 *       {posts.map(p => (
 *         <li key={p.slug} onClick={() => navigateToPost(p.slug)}>
 *           {p.title}
 *         </li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useBlogRouter(basePath = '/blog') {
  const [currentSlug, setCurrentSlug] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const path = window.location.pathname;
    const match = path.match(new RegExp(`^${basePath}/(.+)$`));
    return match ? match[1] : null;
  });

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const match = path.match(new RegExp(`^${basePath}/(.+)$`));
      setCurrentSlug(match ? match[1] : null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [basePath]);

  const navigateToPost = useCallback(
    (slug: string) => {
      window.history.pushState({}, '', `${basePath}/${slug}`);
      setCurrentSlug(slug);
    },
    [basePath]
  );

  const navigateToIndex = useCallback(() => {
    window.history.pushState({}, '', basePath);
    setCurrentSlug(null);
  }, [basePath]);

  return { currentSlug, navigateToPost, navigateToIndex };
}
