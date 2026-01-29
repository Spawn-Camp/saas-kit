/**
 * Blog post metadata (without content)
 */
export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  canonical?: string;
  headerImage?: string;
  file?: string;
}

/**
 * Blog post with full content
 */
export interface BlogPostWithContent extends BlogPost {
  content: string;
}

/**
 * Configuration for the blog system
 */
export interface BlogConfig {
  /** Base URL for the blog API (e.g., 'https://api.example.com/api/blog') */
  apiBaseUrl: string;

  /** Public URL for the site (used in RSS, meta tags) */
  publicUrl: string;

  /** Site/blog name */
  siteName: string;

  /** Blog description (used in RSS, meta tags) */
  siteDescription: string;

  /** Author information */
  author: {
    name: string;
    title?: string;
    url?: string;
  };

  /** Optional: Custom fetch function (for SSR, testing, etc.) */
  fetch?: typeof fetch;
}

/**
 * Parsed frontmatter from markdown files
 */
export interface Frontmatter {
  title?: string;
  slug?: string;
  date?: string;
  description?: string;
  tags?: string[];
  canonical?: string;
  headerImage?: string;
}

/**
 * Blog loader instance returned by createBlogLoader
 */
export interface BlogLoader {
  /** Get all blog posts (metadata only) */
  getBlogPosts: () => Promise<BlogPost[]>;

  /** Load a single blog post with content */
  loadBlogPost: (slug: string) => Promise<BlogPostWithContent | null>;

  /** Get posts filtered by tag */
  getBlogPostsByTag: (tag: string) => Promise<BlogPost[]>;

  /** Get all unique tags across all posts */
  getAllTags: () => Promise<string[]>;

  /** Clear the internal cache */
  clearCache: () => void;

  /** Get the current configuration */
  getConfig: () => BlogConfig;
}
