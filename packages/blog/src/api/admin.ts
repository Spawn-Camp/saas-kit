/**
 * Express API routes for blog administration
 *
 * Admin routes for creating, updating, and deleting blog posts.
 * Requires authentication middleware to be applied.
 *
 * @example
 * ```typescript
 * import express from 'express';
 * import { createAdminBlogRouter } from '@spawncamp/blog/api/admin';
 * import { authenticateAdminToken } from './middleware/admin-auth';
 *
 * const app = express();
 *
 * const blogAdminRouter = createAdminBlogRouter({
 *   query: async (sql, params) => db.query(sql, params),
 *   imagesDir: '/var/www/public/blog-images',
 *   imagesBaseUrl: 'https://cdn.example.com',
 *   getUserId: (req) => req.adminUser.id,
 * });
 *
 * app.use('/api/admin/blog', authenticateAdminToken, blogAdminRouter);
 * ```
 */

import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import type { QueryFunction } from './index.js';

/**
 * Configuration for the admin blog router
 */
export interface AdminBlogRouterConfig {
  /** Database query function */
  query: QueryFunction;

  /** Directory to store uploaded images */
  imagesDir: string;

  /** Base URL for serving images */
  imagesBaseUrl: string;

  /** Function to get the current user ID from request */
  getUserId: (req: Request) => string;

  /** Optional: Function to log admin actions */
  auditLog?: (
    action: string,
    resourceType: string
  ) => (req: Request, res: Response, next: NextFunction) => void;

  /** Table name for blog posts (default: 'blog_posts') */
  tableName?: string;

  /** Table name for blog edits (default: 'blog_edits') */
  editsTableName?: string;

  /** Table name for blog drafts (default: 'blog_drafts') */
  draftsTableName?: string;
}

/**
 * Parse frontmatter from markdown content
 */
function parseFrontmatter(content: string): {
  frontmatter: Record<string, unknown>;
  body: string;
} {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: content };

  const frontmatter: Record<string, unknown> = {};
  const lines = match[1].split('\n');

  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    let value: string | string[] = line.slice(colonIndex + 1).trim();

    // Handle arrays like [tag1, tag2]
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''));
    } else {
      // Remove quotes
      value = value.replace(/^["']|["']$/g, '');
    }

    frontmatter[key] = value;
  }

  return { frontmatter, body: match[2] };
}

/**
 * Generate frontmatter string from object
 */
function generateFrontmatter(meta: Record<string, unknown>): string {
  const lines = ['---'];

  if (meta.title) lines.push(`title: "${meta.title}"`);
  if (meta.slug) lines.push(`slug: ${meta.slug}`);
  if (meta.date) lines.push(`date: ${meta.date}`);
  if (meta.description) lines.push(`description: "${meta.description}"`);
  if (meta.tags && Array.isArray(meta.tags) && meta.tags.length > 0) {
    lines.push(`tags: [${meta.tags.map((t: string) => `"${t}"`).join(', ')}]`);
  }
  if (meta.canonical) lines.push(`canonical: ${meta.canonical}`);

  lines.push('---');
  return lines.join('\n');
}

/**
 * Generate full content from metadata and body
 */
function generateContent(meta: Record<string, unknown>, body: string): string {
  const frontmatter = generateFrontmatter(meta);
  return `${frontmatter}\n\n${body || ''}`;
}

/**
 * Sanitize a slug to be URL-safe
 */
function sanitizeSlug(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Create Express router for admin blog endpoints
 */
export function createAdminBlogRouter(config: AdminBlogRouterConfig): Router {
  const router = Router();
  const {
    query,
    imagesDir,
    imagesBaseUrl,
    getUserId,
    auditLog,
  } = config;

  const tableName = config.tableName || 'blog_posts';
  const editsTableName = config.editsTableName || 'blog_edits';
  const draftsTableName = config.draftsTableName || 'blog_drafts';

  // Ensure images directory exists
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  // Configure multer for image uploads
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, imagesDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${uuidv4()}${ext}`;
      cb(null, uniqueName);
    },
  });

  const imageFilter: multer.Options['fileFilter'] = (
    _req,
    file,
    cb
  ) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed. Use JPEG, PNG, GIF, or WebP.`));
    }
  };

  const upload = multer({
    storage,
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  });

  // Helper to wrap routes with optional audit logging
  const withAudit = (action: string, resourceType: string) => {
    if (auditLog) {
      return auditLog(action, resourceType);
    }
    return (_req: Request, _res: Response, next: NextFunction) => next();
  };

  // GET / - List all blog posts
  router.get('/', async (req: Request, res: Response) => {
    try {
      const postsResult = await query(
        `SELECT
          id, slug, title, description, date, tags, canonical_url, is_published, updated_at
         FROM ${tableName}
         ORDER BY date DESC, created_at DESC`
      );

      const files = postsResult.rows.map((post) => ({
        name: `${post.date}-${post.slug}.md`,
        path: post.slug,
        type: 'file',
        modified_at: post.updated_at,
        meta: {
          title: post.title,
          slug: post.slug,
          date:
            post.date instanceof Date
              ? post.date.toISOString().slice(0, 10)
              : post.date,
          description: post.description || '',
          tags: post.tags || [],
          canonical: post.canonical_url || null,
        },
      }));

      const editsResult = await query(
        `SELECT
          be.file_path,
          be.action,
          be.created_at,
          u.name as editor_name
         FROM ${editsTableName} be
         LEFT JOIN users u ON be.admin_user_id = u.id
         ORDER BY be.created_at DESC
         LIMIT 20`
      );

      res.json({
        files,
        recent_edits: editsResult.rows,
        storage: 'database',
      });
    } catch (error) {
      console.error('List blog error:', error);
      res.status(500).json({ error: 'Failed to list blog posts' });
    }
  });

  // GET /file - Get post content
  router.get('/file', async (req: Request, res: Response) => {
    try {
      const slug = req.query.path as string;
      const userId = getUserId(req);

      if (!slug) {
        return res.status(400).json({ error: 'Slug is required' });
      }

      const postResult = await query(
        `SELECT * FROM ${tableName} WHERE slug = $1`,
        [slug]
      );

      if (postResult.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const post = postResult.rows[0];

      const frontmatter = {
        title: post.title || '',
        slug: post.slug || '',
        date:
          post.date instanceof Date
            ? post.date.toISOString().slice(0, 10)
            : post.date || '',
        description: post.description || '',
        tags: post.tags || [],
        canonical: post.canonical_url || '',
      };

      const body = (post.body as string) || '';
      const content =
        (post.content as string) || generateContent(frontmatter, body);

      const draftResult = await query(
        `SELECT content, updated_at
         FROM ${draftsTableName}
         WHERE file_path = $1 AND admin_user_id = $2`,
        [slug, userId]
      );

      res.json({
        path: slug,
        content,
        frontmatter,
        body,
        header_image: post.header_image || null,
        external_links: post.external_links || [],
        source_type: post.source_type || 'manual',
        source_id: post.source_id,
        draft: draftResult.rows.length > 0 ? draftResult.rows[0] : null,
      });
    } catch (error) {
      console.error('Get blog post error:', error);
      res.status(500).json({ error: 'Failed to read post' });
    }
  });

  // POST /file - Create new blog post
  router.post(
    '/file',
    withAudit('blog_create', 'blog'),
    async (req: Request, res: Response) => {
      try {
        const userId = getUserId(req);
        const { title, slug, date, description, tags, canonical, body, header_image } =
          req.body;

        if (!title || !slug || !date) {
          return res
            .status(400)
            .json({ error: 'Title, slug, and date are required' });
        }

        const safeSlug = sanitizeSlug(slug);

        const existingResult = await query(
          `SELECT id FROM ${tableName} WHERE slug = $1`,
          [safeSlug]
        );

        if (existingResult.rows.length > 0) {
          return res
            .status(400)
            .json({ error: 'A post with this slug already exists' });
        }

        const meta = {
          title,
          slug: safeSlug,
          date,
          description,
          tags: tags || [],
          canonical,
        };
        const postBody = body || `# ${title}\n\nStart writing your post here...`;
        const content = generateContent(meta, postBody);

        await query(
          `INSERT INTO ${tableName} (slug, title, description, date, tags, canonical_url, content, body, header_image, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)`,
          [
            safeSlug,
            title,
            description || null,
            date,
            tags || [],
            canonical || null,
            content,
            postBody,
            header_image || null,
          ]
        );

        await query(
          `INSERT INTO ${editsTableName} (file_path, admin_user_id, action)
           VALUES ($1, $2, 'create')`,
          [safeSlug, userId]
        );

        res.status(201).json({
          path: safeSlug,
          message: 'Blog post created successfully',
        });
      } catch (error) {
        console.error('Create blog post error:', error);
        res.status(500).json({ error: 'Failed to create blog post' });
      }
    }
  );

  // PUT /file - Update blog post
  router.put(
    '/file',
    withAudit('blog_update', 'blog'),
    async (req: Request, res: Response) => {
      try {
        const slug = req.query.path as string;
        const userId = getUserId(req);
        const { content, external_links, header_image } = req.body;

        if (!slug) {
          return res.status(400).json({ error: 'Slug is required' });
        }

        const existingResult = await query(
          `SELECT * FROM ${tableName} WHERE slug = $1`,
          [slug]
        );

        if (existingResult.rows.length === 0) {
          return res.status(404).json({ error: 'Post not found' });
        }

        const existingPost = existingResult.rows[0];
        const previousContent = existingPost.content;

        const { frontmatter, body } = parseFrontmatter(content);

        const newSlug = (frontmatter.slug as string) || slug;
        const safeNewSlug = sanitizeSlug(newSlug);

        if (safeNewSlug !== slug) {
          const conflictResult = await query(
            `SELECT id FROM ${tableName} WHERE slug = $1`,
            [safeNewSlug]
          );
          if (conflictResult.rows.length > 0) {
            return res
              .status(400)
              .json({ error: 'A post with this slug already exists' });
          }
        }

        await query(
          `UPDATE ${tableName} SET
            slug = $1,
            title = $2,
            description = $3,
            date = $4,
            tags = $5,
            canonical_url = $6,
            content = $7,
            body = $8,
            external_links = COALESCE($9, external_links),
            header_image = COALESCE($10, header_image),
            updated_at = NOW()
           WHERE slug = $11`,
          [
            safeNewSlug,
            frontmatter.title || 'Untitled',
            frontmatter.description || null,
            frontmatter.date || existingPost.date,
            Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
            frontmatter.canonical || null,
            content,
            body,
            external_links ? JSON.stringify(external_links) : null,
            header_image !== undefined ? header_image : null,
            slug,
          ]
        );

        await query(
          `INSERT INTO ${editsTableName} (file_path, admin_user_id, action, previous_content)
           VALUES ($1, $2, $3, $4)`,
          [
            safeNewSlug,
            userId,
            safeNewSlug !== slug ? 'rename' : 'update',
            previousContent,
          ]
        );

        await query(
          `DELETE FROM ${draftsTableName} WHERE file_path = $1 AND admin_user_id = $2`,
          [slug, userId]
        );

        res.json({
          path: safeNewSlug,
          renamed: safeNewSlug !== slug,
          message: 'Blog post updated successfully',
        });
      } catch (error) {
        console.error('Update blog post error:', error);
        res.status(500).json({ error: 'Failed to update blog post' });
      }
    }
  );

  // DELETE /file - Delete blog post
  router.delete(
    '/file',
    withAudit('blog_delete', 'blog'),
    async (req: Request, res: Response) => {
      try {
        const slug = req.query.path as string;
        const userId = getUserId(req);

        if (!slug) {
          return res.status(400).json({ error: 'Slug is required' });
        }

        const postResult = await query(
          `SELECT content FROM ${tableName} WHERE slug = $1`,
          [slug]
        );

        if (postResult.rows.length === 0) {
          return res.status(404).json({ error: 'Post not found' });
        }

        const previousContent = postResult.rows[0].content;

        await query(`DELETE FROM ${tableName} WHERE slug = $1`, [slug]);

        await query(
          `INSERT INTO ${editsTableName} (file_path, admin_user_id, action, previous_content)
           VALUES ($1, $2, 'delete', $3)`,
          [slug, userId, previousContent]
        );

        await query(`DELETE FROM ${draftsTableName} WHERE file_path = $1`, [slug]);

        res.json({
          path: slug,
          message: 'Blog post deleted successfully',
        });
      } catch (error) {
        console.error('Delete blog post error:', error);
        res.status(500).json({ error: 'Failed to delete blog post' });
      }
    }
  );

  // POST /draft - Save draft (autosave)
  router.post('/draft', async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      const { path: slug, content } = req.body;

      if (!slug || content === undefined) {
        return res.status(400).json({ error: 'Slug and content are required' });
      }

      await query(
        `INSERT INTO ${draftsTableName} (file_path, admin_user_id, content)
         VALUES ($1, $2, $3)
         ON CONFLICT (file_path, admin_user_id)
         DO UPDATE SET content = $3, updated_at = NOW()`,
        [slug, userId, content]
      );

      res.json({ message: 'Draft saved' });
    } catch (error) {
      console.error('Save blog draft error:', error);
      res.status(500).json({ error: 'Failed to save draft' });
    }
  });

  // DELETE /draft - Delete draft
  router.delete('/draft', async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      const slug = req.query.path as string;

      if (!slug) {
        return res.status(400).json({ error: 'Slug is required' });
      }

      await query(
        `DELETE FROM ${draftsTableName} WHERE file_path = $1 AND admin_user_id = $2`,
        [slug, userId]
      );

      res.json({ message: 'Draft deleted' });
    } catch (error) {
      console.error('Delete blog draft error:', error);
      res.status(500).json({ error: 'Failed to delete draft' });
    }
  });

  // GET /history - Get edit history
  router.get('/history', async (req: Request, res: Response) => {
    try {
      const slug = req.query.path as string;

      if (!slug) {
        return res.status(400).json({ error: 'Slug is required' });
      }

      const result = await query(
        `SELECT
          be.id,
          be.action,
          be.created_at,
          be.previous_content,
          u.name as editor_name,
          u.email as editor_email
         FROM ${editsTableName} be
         LEFT JOIN users u ON be.admin_user_id = u.id
         WHERE be.file_path = $1
         ORDER BY be.created_at DESC
         LIMIT 50`,
        [slug]
      );

      res.json({
        path: slug,
        history: result.rows,
      });
    } catch (error) {
      console.error('Get blog history error:', error);
      res.status(500).json({ error: 'Failed to get post history' });
    }
  });

  // POST /upload-image - Upload blog image
  router.post(
    '/upload-image',
    upload.single('image'),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'No image uploaded' });
        }

        const imageUrl = `${imagesBaseUrl}/blog-images/${req.file.filename}`;

        res.json({
          url: imageUrl,
          filename: req.file.filename,
          size: req.file.size,
          mimeType: req.file.mimetype,
        });
      } catch (error) {
        console.error('Blog image upload error:', error);
        res.status(500).json({ error: 'Failed to upload image' });
      }
    }
  );

  // GET /images - List uploaded images
  router.get('/images', async (_req: Request, res: Response) => {
    try {
      const files = fs
        .readdirSync(imagesDir)
        .filter((f) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f))
        .map((filename) => {
          const stats = fs.statSync(path.join(imagesDir, filename));
          return {
            filename,
            url: `${imagesBaseUrl}/blog-images/${filename}`,
            size: stats.size,
            uploadedAt: stats.mtime,
          };
        })
        .sort(
          (a, b) =>
            new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
        );

      res.json({ images: files });
    } catch (error) {
      console.error('List blog images error:', error);
      res.status(500).json({ error: 'Failed to list images' });
    }
  });

  return router;
}
