# @spawncamp/blog

A lightweight, configurable blog system for SaaS applications. Features markdown with frontmatter, API-first architecture with optional local file fallback, and built-in admin editing.

## Features

- **API-first loading** with optional local file fallback (for development)
- **Markdown with frontmatter** - Standard markdown files with YAML metadata
- **Built-in caching** - Automatic in-memory caching for performance
- **React hooks** - `useBlogPosts`, `useBlogPost`, `useBlogRouter`, etc.
- **Express API routes** - Public and admin endpoints ready to mount
- **Image uploads** - Built-in multer configuration for blog images
- **Edit history** - Track all changes with audit trail
- **Autosave drafts** - Per-user draft saving

## Installation

```bash
npm install @spawncamp/blog
```

## Quick Start

### 1. Create a blog loader

```typescript
import { createBlogLoader } from '@spawncamp/blog';

const blog = createBlogLoader({
  apiBaseUrl: 'https://api.example.com/api/blog',
  publicUrl: 'https://example.com',
  siteName: 'My Blog',
  siteDescription: 'Thoughts and ideas',
  author: { name: 'Jane Doe', title: 'Founder' }
});

// Fetch all posts
const posts = await blog.getBlogPosts();

// Fetch a single post
const post = await blog.loadBlogPost('my-first-post');
```

### 2. Use React hooks

```tsx
import { BlogProvider, useBlogPosts, useBlogPost } from '@spawncamp/blog/react';

const config = {
  apiBaseUrl: '/api/blog',
  publicUrl: 'https://example.com',
  siteName: 'My Blog',
  siteDescription: 'Thoughts and ideas',
  author: { name: 'Jane Doe' }
};

function App() {
  return (
    <BlogProvider config={config}>
      <BlogList />
    </BlogProvider>
  );
}

function BlogList() {
  const { posts, loading, error } = useBlogPosts();

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <ul>
      {posts.map(post => (
        <li key={post.slug}>{post.title}</li>
      ))}
    </ul>
  );
}
```

### 3. Mount Express routes

```typescript
import express from 'express';
import { createPublicBlogRouter } from '@spawncamp/blog/api';
import { createAdminBlogRouter } from '@spawncamp/blog/api/admin';
import { authenticateAdminToken } from './middleware/admin-auth';

const app = express();

// Public routes (no auth)
app.use('/api/blog', createPublicBlogRouter({
  query: (sql, params) => db.query(sql, params),
  publicUrl: 'https://example.com',
  siteName: 'My Blog',
  siteDescription: 'Thoughts and ideas',
}));

// Admin routes (with auth)
app.use('/api/admin/blog', authenticateAdminToken, createAdminBlogRouter({
  query: (sql, params) => db.query(sql, params),
  imagesDir: '/var/www/public/blog-images',
  imagesBaseUrl: 'https://cdn.example.com',
  getUserId: (req) => req.adminUser.id,
}));
```

## With Local File Fallback (Vite)

For development without a running backend, use the fallback loader:

```tsx
import { createBlogLoaderWithFallback } from '@spawncamp/blog';

// Import local markdown files
const blogModules = import.meta.glob('/blog/*.md', {
  query: '?raw',
  import: 'default'
});

const blog = createBlogLoaderWithFallback(config, blogModules);

// Or in React:
<BlogProvider config={config} blogModules={blogModules}>
  <Blog />
</BlogProvider>
```

## Database Schema

The blog system expects these tables (PostgreSQL):

```sql
-- Blog posts
CREATE TABLE blog_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(200) NOT NULL UNIQUE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  tags TEXT[] DEFAULT '{}',
  canonical_url TEXT,
  content TEXT,           -- Full markdown with frontmatter
  body TEXT,              -- Markdown body only
  header_image TEXT,
  external_links JSONB,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Edit history
CREATE TABLE blog_edits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  file_path VARCHAR(500) NOT NULL,
  admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(20) NOT NULL,
  previous_content TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Autosave drafts
CREATE TABLE blog_drafts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  file_path VARCHAR(500) NOT NULL,
  admin_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(file_path, admin_user_id)
);
```

## API Reference

### Loader Functions

| Function | Description |
|----------|-------------|
| `createBlogLoader(config)` | Create a blog loader instance |
| `createBlogLoaderWithFallback(config, modules)` | Create loader with local file fallback |
| `parseFrontmatter(content)` | Parse YAML frontmatter from markdown |

### React Hooks

| Hook | Description |
|------|-------------|
| `useBlogPosts()` | Fetch all blog posts |
| `useBlogPost(slug)` | Fetch a single post by slug |
| `useBlogPostsByTag(tag)` | Fetch posts filtered by tag |
| `useBlogTags()` | Fetch all unique tags |
| `useBlogRouter(basePath)` | URL-based routing for blog |
| `useBlog()` | Access the blog loader directly |
| `useBlogConfig()` | Access the blog configuration |

### Express Routes

**Public Router** (`createPublicBlogRouter`):
- `GET /` - List published posts
- `GET /:slug` - Get single post
- `GET /rss.xml` - RSS feed

**Admin Router** (`createAdminBlogRouter`):
- `GET /` - List all posts (including unpublished)
- `GET /file` - Get post content for editing
- `POST /file` - Create new post
- `PUT /file` - Update post
- `DELETE /file` - Delete post
- `POST /draft` - Save autosave draft
- `DELETE /draft` - Delete draft
- `GET /history` - Get edit history
- `POST /upload-image` - Upload blog image
- `GET /images` - List uploaded images

## Utilities

```typescript
import { formatBlogDate, slugify, generateFrontmatter } from '@spawncamp/blog';

formatBlogDate('2024-01-15'); // "January 15, 2024"
slugify('Hello World!'); // "hello-world"
generateFrontmatter({ title: 'My Post', date: '2024-01-15' });
```

## License

MIT
