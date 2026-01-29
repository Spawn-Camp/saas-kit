/**
 * Express API routes for the blog system
 *
 * Public routes for reading blog posts (no authentication required).
 *
 * @example
 * ```typescript
 * import express from 'express';
 * import { createPublicBlogRouter } from '@spawncamp/blog/api';
 *
 * const app = express();
 *
 * const blogRouter = createPublicBlogRouter({
 *   query: async (sql, params) => db.query(sql, params),
 *   publicUrl: 'https://example.com',
 *   siteName: 'My Blog',
 *   siteDescription: 'Thoughts and ideas',
 * });
 *
 * app.use('/api/blog', blogRouter);
 * ```
 */

import { Router, type Request, type Response } from 'express';

/**
 * Database query function signature
 */
export type QueryFunction = (
  sql: string,
  params?: unknown[]
) => Promise<{ rows: Record<string, unknown>[] }>;

/**
 * Configuration for the public blog router
 */
export interface PublicBlogRouterConfig {
  /** Database query function */
  query: QueryFunction;

  /** Public URL for the site (used in RSS) */
  publicUrl: string;

  /** Site/blog name (used in RSS) */
  siteName: string;

  /** Blog description (used in RSS) */
  siteDescription: string;

  /** Table name for blog posts (default: 'blog_posts') */
  tableName?: string;
}

/**
 * Create Express router for public blog endpoints
 *
 * Provides:
 * - GET / - List all published posts
 * - GET /:slug - Get a single post
 * - GET /rss.xml - RSS feed
 */
export function createPublicBlogRouter(
  config: PublicBlogRouterConfig
): Router {
  const router = Router();
  const { query, publicUrl, siteName, siteDescription } = config;
  const tableName = config.tableName || 'blog_posts';

  // GET / - List all published blog posts
  router.get('/', async (_req: Request, res: Response) => {
    try {
      const postsResult = await query(
        `SELECT
          slug, title, description, date, tags, header_image
         FROM ${tableName}
         WHERE is_published = true
         ORDER BY date DESC`
      );

      const posts = postsResult.rows.map((post) => ({
        slug: post.slug,
        title: post.title,
        description: post.description || '',
        date:
          post.date instanceof Date
            ? post.date.toISOString().slice(0, 10)
            : post.date,
        tags: post.tags || [],
        headerImage: post.header_image || null,
      }));

      res.json({ posts });
    } catch (error) {
      console.error('List public blog posts error:', error);
      res.status(500).json({ error: 'Failed to list blog posts' });
    }
  });

  // GET /rss.xml - RSS feed (must be before /:slug)
  router.get('/rss.xml', async (_req: Request, res: Response) => {
    try {
      const postsResult = await query(
        `SELECT
          slug, title, description, date, body
         FROM ${tableName}
         WHERE is_published = true
         ORDER BY date DESC
         LIMIT 20`
      );

      const items = postsResult.rows
        .map((post) => {
          const pubDate = new Date(post.date as string).toUTCString();
          return `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${publicUrl}/blog/${post.slug}</link>
      <guid>${publicUrl}/blog/${post.slug}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${post.description || ''}]]></description>
    </item>`;
        })
        .join('');

      const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${siteName}</title>
    <link>${publicUrl}/blog</link>
    <description>${siteDescription}</description>
    <language>en-us</language>
    <atom:link href="${publicUrl}/api/blog/rss.xml" rel="self" type="application/rss+xml"/>
    ${items}
  </channel>
</rss>`;

      res.set('Content-Type', 'application/rss+xml');
      res.send(rss);
    } catch (error) {
      console.error('Generate RSS feed error:', error);
      res.status(500).json({ error: 'Failed to generate RSS feed' });
    }
  });

  // GET /:slug - Get a single blog post
  router.get('/:slug', async (req: Request, res: Response) => {
    try {
      const { slug } = req.params;

      const postResult = await query(
        `SELECT
          slug, title, description, date, tags, canonical_url, body, content, header_image
         FROM ${tableName}
         WHERE slug = $1 AND is_published = true`,
        [slug]
      );

      if (postResult.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const post = postResult.rows[0];

      res.json({
        slug: post.slug,
        title: post.title,
        description: post.description || '',
        date:
          post.date instanceof Date
            ? post.date.toISOString().slice(0, 10)
            : post.date,
        tags: post.tags || [],
        canonical: post.canonical_url || null,
        headerImage: post.header_image || null,
        content: post.body || '', // Return the body (markdown without frontmatter)
      });
    } catch (error) {
      console.error('Get public blog post error:', error);
      res.status(500).json({ error: 'Failed to get blog post' });
    }
  });

  return router;
}

// Re-export types
export type { PublicBlogRouterConfig as BlogRouterConfig };
