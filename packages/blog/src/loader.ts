/**
 * Blog Loader - Configurable blog post fetching with caching
 *
 * Creates a blog loader instance that fetches posts from an API.
 * Supports optional fallback to local markdown files for development.
 */

import type {
  BlogPost,
  BlogPostWithContent,
  BlogConfig,
  BlogLoader,
  Frontmatter,
} from './types.js';

/**
 * Parse YAML frontmatter from markdown content (browser-compatible)
 */
export function parseFrontmatter(rawContent: string): {
  data: Frontmatter;
  content: string;
} {
  const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
  const match = rawContent.match(frontmatterRegex);

  if (!match) {
    return { data: {}, content: rawContent };
  }

  const yamlContent = match[1];
  const markdownContent = match[2];
  const data: Frontmatter = {};

  // Parse simple YAML (key: value pairs)
  yamlContent.split('\n').forEach((line) => {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) return;

    const key = line.slice(0, colonIndex).trim();
    let value: string | string[] = line.slice(colonIndex + 1).trim();

    // Remove quotes if present
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    // Handle arrays like [tag1, tag2]
    if (value.startsWith('[') && value.endsWith(']')) {
      const arrayContent = value.slice(1, -1);
      const items = arrayContent
        .split(',')
        .map((item) => {
          let trimmed = item.trim();
          // Remove quotes from array items
          if (
            (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
            (trimmed.startsWith("'") && trimmed.endsWith("'"))
          ) {
            trimmed = trimmed.slice(1, -1);
          }
          return trimmed;
        })
        .filter(Boolean);
      (data as Record<string, unknown>)[key] = items;
    } else {
      (data as Record<string, unknown>)[key] = value;
    }
  });

  return { data, content: markdownContent };
}

/**
 * Extract slug from filename (YYYY-MM-DD-slug.md -> slug)
 */
export function extractSlugFromFilename(filename: string): string {
  const match = filename.match(/^\d{4}-\d{2}-\d{2}-(.+)\.md$/);
  return match ? match[1] : filename.replace('.md', '');
}

/**
 * Extract date from filename (YYYY-MM-DD-slug.md -> YYYY-MM-DD)
 */
export function extractDateFromFilename(filename: string): string {
  const match = filename.match(/^(\d{4}-\d{2}-\d{2})-/);
  return match ? match[1] : '';
}

/**
 * Create a blog loader instance with the given configuration
 */
export function createBlogLoader(config: BlogConfig): BlogLoader {
  // Use provided fetch or global fetch
  const fetchFn = config.fetch || fetch;

  // Cache for loaded content
  const contentCache: Record<string, BlogPostWithContent> = {};
  let postsCache: BlogPost[] | null = null;

  /**
   * Fetch posts from API
   */
  async function fetchPostsFromAPI(): Promise<BlogPost[] | null> {
    try {
      const response = await fetchFn(config.apiBaseUrl);
      if (!response.ok) {
        console.warn('Blog API returned non-OK status:', response.status);
        return null;
      }
      const data = await response.json();
      // Map API response to BlogPost interface
      return (data.posts || []).map((post: Record<string, unknown>) => ({
        slug: post.slug as string,
        title: post.title as string,
        date: post.date as string,
        description: (post.description as string) || '',
        tags: (post.tags as string[]) || [],
        headerImage: (post.headerImage as string) || undefined,
      }));
    } catch (error) {
      console.warn('Failed to fetch blog posts from API:', error);
      return null;
    }
  }

  /**
   * Fetch single post from API
   */
  async function fetchPostFromAPI(
    slug: string
  ): Promise<BlogPostWithContent | null> {
    try {
      const response = await fetchFn(`${config.apiBaseUrl}/${slug}`);
      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        console.warn('Blog API returned non-OK status:', response.status);
        return null;
      }
      const data = await response.json();
      return {
        slug: data.slug,
        title: data.title,
        date: data.date,
        description: data.description || '',
        tags: data.tags || [],
        canonical: data.canonical,
        headerImage: data.headerImage || undefined,
        content: data.content || '',
      };
    } catch (error) {
      console.warn('Failed to fetch blog post from API:', error);
      return null;
    }
  }

  /**
   * Get all blog posts (sorted by date, newest first)
   */
  async function getBlogPosts(): Promise<BlogPost[]> {
    if (postsCache) return postsCache;

    const apiPosts = await fetchPostsFromAPI();
    if (apiPosts && apiPosts.length > 0) {
      postsCache = apiPosts;
      return postsCache;
    }

    // Return empty array if API fails (no local fallback in base loader)
    postsCache = [];
    return postsCache;
  }

  /**
   * Load a single blog post with content
   */
  async function loadBlogPost(
    slug: string
  ): Promise<BlogPostWithContent | null> {
    if (contentCache[slug]) return contentCache[slug];

    const apiPost = await fetchPostFromAPI(slug);
    if (apiPost) {
      contentCache[slug] = apiPost;
      return apiPost;
    }

    return null;
  }

  /**
   * Clear caches
   */
  function clearCache(): void {
    postsCache = null;
    Object.keys(contentCache).forEach((key) => delete contentCache[key]);
  }

  /**
   * Get posts by tag
   */
  async function getBlogPostsByTag(tag: string): Promise<BlogPost[]> {
    const posts = await getBlogPosts();
    return posts.filter((post) => post.tags.includes(tag.toLowerCase()));
  }

  /**
   * Get all unique tags
   */
  async function getAllTags(): Promise<string[]> {
    const posts = await getBlogPosts();
    const tagSet = new Set<string>();
    posts.forEach((post) => post.tags.forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet).sort();
  }

  /**
   * Get the current configuration
   */
  function getConfig(): BlogConfig {
    return { ...config };
  }

  return {
    getBlogPosts,
    loadBlogPost,
    getBlogPostsByTag,
    getAllTags,
    clearCache,
    getConfig,
  };
}

/**
 * Create a blog loader with Vite local file fallback support
 *
 * This variant supports falling back to local markdown files when the API
 * is unavailable, useful for development without a running backend.
 *
 * @param config - Blog configuration
 * @param blogModules - Result of import.meta.glob('/blog/*.md', { query: '?raw', import: 'default' })
 */
export function createBlogLoaderWithFallback(
  config: BlogConfig,
  blogModules: Record<string, () => Promise<string>>
): BlogLoader {
  const baseLoader = createBlogLoader(config);

  // Cache for loaded content
  const contentCache: Record<string, BlogPostWithContent> = {};
  let postsCache: BlogPost[] | null = null;

  /**
   * Load posts from local files (fallback)
   */
  async function loadPostsFromFiles(): Promise<BlogPost[]> {
    const posts: BlogPost[] = [];

    for (const [path, loader] of Object.entries(blogModules)) {
      try {
        const rawContent = await loader();
        const { data: frontmatter } = parseFrontmatter(rawContent);
        const filename = path.split('/').pop() || '';

        const post: BlogPost = {
          slug: frontmatter.slug || extractSlugFromFilename(filename),
          title: frontmatter.title || 'Untitled',
          date: frontmatter.date || extractDateFromFilename(filename),
          description: frontmatter.description || '',
          tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
          canonical: frontmatter.canonical,
          file: filename,
        };

        posts.push(post);
      } catch (error) {
        console.error(`Failed to load blog post: ${path}`, error);
      }
    }

    // Sort by date descending (newest first)
    return posts.sort((a, b) => {
      const dateA = new Date(a.date).getTime() || 0;
      const dateB = new Date(b.date).getTime() || 0;
      return dateB - dateA;
    });
  }

  /**
   * Load single post from local files (fallback)
   */
  async function loadPostFromFiles(
    slug: string
  ): Promise<BlogPostWithContent | null> {
    for (const [path, loader] of Object.entries(blogModules)) {
      try {
        const rawContent = await loader();
        const { data: frontmatter, content } = parseFrontmatter(rawContent);
        const filename = path.split('/').pop() || '';
        const postSlug = frontmatter.slug || extractSlugFromFilename(filename);

        if (postSlug === slug) {
          return {
            slug: postSlug,
            title: frontmatter.title || 'Untitled',
            date: frontmatter.date || extractDateFromFilename(filename),
            description: frontmatter.description || '',
            tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
            canonical: frontmatter.canonical,
            file: filename,
            content: content.trim(),
          };
        }
      } catch (error) {
        console.error(`Failed to parse blog post: ${path}`, error);
      }
    }

    return null;
  }

  /**
   * Get all blog posts with local fallback
   */
  async function getBlogPosts(): Promise<BlogPost[]> {
    if (postsCache) return postsCache;

    // Try API first
    const apiPosts = await baseLoader.getBlogPosts();
    if (apiPosts && apiPosts.length > 0) {
      postsCache = apiPosts;
      return postsCache;
    }

    // Fall back to local files
    postsCache = await loadPostsFromFiles();
    return postsCache;
  }

  /**
   * Load a single blog post with local fallback
   */
  async function loadBlogPost(
    slug: string
  ): Promise<BlogPostWithContent | null> {
    if (contentCache[slug]) return contentCache[slug];

    // Try API first
    const apiPost = await baseLoader.loadBlogPost(slug);
    if (apiPost) {
      contentCache[slug] = apiPost;
      return apiPost;
    }

    // Fall back to local files
    const localPost = await loadPostFromFiles(slug);
    if (localPost) {
      contentCache[slug] = localPost;
      return localPost;
    }

    return null;
  }

  /**
   * Clear caches
   */
  function clearCache(): void {
    postsCache = null;
    Object.keys(contentCache).forEach((key) => delete contentCache[key]);
    baseLoader.clearCache();
  }

  /**
   * Get posts by tag
   */
  async function getBlogPostsByTag(tag: string): Promise<BlogPost[]> {
    const posts = await getBlogPosts();
    return posts.filter((post) => post.tags.includes(tag.toLowerCase()));
  }

  /**
   * Get all unique tags
   */
  async function getAllTags(): Promise<string[]> {
    const posts = await getBlogPosts();
    const tagSet = new Set<string>();
    posts.forEach((post) => post.tags.forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet).sort();
  }

  return {
    getBlogPosts,
    loadBlogPost,
    getBlogPostsByTag,
    getAllTags,
    clearCache,
    getConfig: baseLoader.getConfig,
  };
}
