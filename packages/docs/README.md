# @spawncamp/docs

Filesystem-based documentation editor with history tracking and admin API.

## Features

- **File tree navigation** - Browse markdown files in a directory structure
- **Document CRUD** - Create, read, update, delete markdown documents
- **Edit history** - Version tracking with restore capability
- **Draft autosave** - Prevent data loss with automatic draft saving
- **Full-text search** - Search across document titles and content
- **Express API** - Ready-to-use REST endpoints

## Installation

```bash
npm install @spawncamp/docs
```

## Quick Start

```typescript
import { createDocsManager } from '@spawncamp/docs';

const manager = createDocsManager({
  basePath: './docs',
  maxHistoryEntries: 50,
});

// Get file tree
const tree = await manager.getFileTree();
console.log(tree);
// {
//   name: 'docs',
//   path: '.',
//   type: 'directory',
//   children: [
//     { name: 'getting-started.md', path: 'getting-started.md', type: 'file' },
//     { name: 'guides', path: 'guides', type: 'directory', children: [...] },
//   ]
// }

// Read a document
const doc = await manager.readDocument('getting-started.md');
console.log(doc.content);

// Save with history tracking
await manager.saveDocument(
  { path: 'getting-started.md', content: '# Updated content' },
  { id: 'user-1', name: 'Admin' }
);

// Get history
const history = await manager.getHistory('getting-started.md');

// Restore from history
await manager.restoreFromHistory('getting-started.md', history.entries[0].id);
```

## Express Integration

```typescript
import express from 'express';
import { createDocsManager } from '@spawncamp/docs';
import { createDocsRouter } from '@spawncamp/docs/express';

const app = express();
app.use(express.json());

const manager = createDocsManager({
  basePath: './docs',
});

// Mount the docs API
app.use('/api/admin/docs', createDocsRouter({
  manager,
  authMiddleware: requireAdmin,  // Your auth middleware
  onAction: (action, path, user) => {
    console.log(`[AUDIT] ${user?.name} ${action} ${path}`);
  },
}));

app.listen(3000);
```

## API Reference

### DocsManager

#### Configuration

```typescript
const manager = createDocsManager({
  // Required: base directory for docs
  basePath: './docs',

  // Optional: directory for history files (default: basePath/.history)
  historyPath: './docs/.history',

  // Optional: directory for draft files (default: basePath/.drafts)
  draftsPath: './docs/.drafts',

  // Optional: max history entries per file (default: 50)
  maxHistoryEntries: 50,

  // Optional: file extensions to include (default: ['.md', '.mdx'])
  extensions: ['.md', '.mdx'],

  // Optional: directories to ignore
  ignoreDirs: ['node_modules', '.git', '.history', '.drafts'],

  // Optional: files to ignore
  ignoreFiles: ['.DS_Store', 'Thumbs.db'],
});
```

#### Methods

| Method | Description |
|--------|-------------|
| `getFileTree()` | Get file tree structure |
| `readDocument(path)` | Read a document |
| `saveDocument(input, user?)` | Save a document (creates history) |
| `deleteDocument(path)` | Delete a document |
| `moveDocument(oldPath, newPath)` | Move/rename a document |
| `createDirectory(path)` | Create a directory |
| `deleteDirectory(path)` | Delete empty directory |
| `getHistory(path, limit?)` | Get document history |
| `getHistoryEntry(path, id)` | Get specific history entry |
| `restoreFromHistory(path, id, user?)` | Restore from history |
| `saveDraft(path, content, userId?)` | Save a draft |
| `getDraft(path)` | Get a draft |
| `deleteDraft(path)` | Delete a draft |
| `search(options)` | Search documents |

### Express Routes

When using `createDocsRouter`, the following endpoints are available:

#### File Tree
- `GET /tree` - Get file tree

#### Documents
- `GET /documents/*` - Read a document
- `PUT /documents/*` - Update a document
- `POST /documents` - Create a document
- `DELETE /documents/*` - Delete a document
- `POST /documents/move` - Move/rename

#### Directories
- `POST /directories` - Create a directory
- `DELETE /directories/*` - Delete a directory

#### History
- `GET /history/*` - Get document history
- `GET /history/:historyId/*` - Get history entry
- `POST /history/:historyId/restore/*` - Restore from history

#### Drafts
- `GET /drafts/*` - Get a draft
- `PUT /drafts/*` - Save a draft
- `DELETE /drafts/*` - Discard a draft

#### Search
- `GET /search?q=query` - Search documents

### Types

#### FileNode

```typescript
interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  modifiedAt?: string;
  size?: number;
}
```

#### Document

```typescript
interface Document {
  path: string;
  name: string;
  content: string;
  modifiedAt: string;
  createdAt: string;
  frontmatter?: Record<string, unknown>;
}
```

#### HistoryEntry

```typescript
interface HistoryEntry {
  id: string;
  path: string;
  content: string;
  savedAt: string;
  userId?: string;
  userName?: string;
}
```

### File Tree Utilities

```typescript
import {
  buildFileTree,
  findNode,
  flattenTree,
  isPathWithinBase,
  normalizePath,
} from '@spawncamp/docs';

// Build tree from any directory
const tree = await buildFileTree('/path/to/docs');

// Find a specific node
const node = findNode(tree, 'guides/authentication.md');

// Get all file paths
const files = flattenTree(tree);
// ['getting-started.md', 'guides/authentication.md', ...]

// Security check
if (!isPathWithinBase('/docs', '../etc/passwd')) {
  throw new Error('Invalid path');
}
```

## Error Handling

```typescript
import { DocsError } from '@spawncamp/docs';

try {
  await manager.readDocument('nonexistent.md');
} catch (error) {
  if (error instanceof DocsError) {
    console.log(error.code);     // 'FILE_NOT_FOUND'
    console.log(error.message);  // 'Document not found: nonexistent.md'
    console.log(error.path);     // 'nonexistent.md'
  }
}
```

Error codes:
- `FILE_NOT_FOUND` - Document doesn't exist
- `DIRECTORY_NOT_FOUND` - Directory doesn't exist
- `FILE_EXISTS` - Document already exists (on create/move)
- `INVALID_PATH` - Path is outside base directory
- `PERMISSION_DENIED` - Access denied
- `HISTORY_NOT_FOUND` - History entry not found
- `DRAFT_NOT_FOUND` - Draft not found

## License

MIT
