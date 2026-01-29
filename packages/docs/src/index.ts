/**
 * @spawncamp/docs - Filesystem-based documentation editor
 *
 * Features:
 * - File tree navigation
 * - Document CRUD operations
 * - Edit history with version restore
 * - Draft autosave
 * - Full-text search
 * - Express API routes
 *
 * @example Basic usage
 * ```typescript
 * import { createDocsManager } from '@spawncamp/docs';
 *
 * const manager = createDocsManager({
 *   basePath: './docs',
 *   maxHistoryEntries: 50,
 * });
 *
 * // Get file tree
 * const tree = await manager.getFileTree();
 *
 * // Read a document
 * const doc = await manager.readDocument('getting-started.md');
 *
 * // Save a document (with history)
 * await manager.saveDocument({
 *   path: 'getting-started.md',
 *   content: '# Getting Started\n\nWelcome!',
 * }, { id: 'user-1', name: 'Admin' });
 *
 * // Search
 * const results = await manager.search({ query: 'authentication' });
 * ```
 *
 * @example With Express
 * ```typescript
 * import { createDocsManager } from '@spawncamp/docs';
 * import { createDocsRouter } from '@spawncamp/docs/express';
 *
 * const manager = createDocsManager({ basePath: './docs' });
 *
 * app.use('/api/admin/docs', createDocsRouter({
 *   manager,
 *   authMiddleware: requireAdmin,
 * }));
 * ```
 */

// Types
export type {
  FileNodeType,
  FileNode,
  FileMetadata,
  Document,
  DocumentDraft,
  SaveDocumentInput,
  HistoryEntry,
  DocumentHistory,
  FileTreeResponse,
  ReadDocumentResponse,
  SaveDocumentResponse,
  MoveDocumentInput,
  DocsManagerOptions,
  DocsErrorCode,
  SearchResult,
  SearchOptions,
} from './types.js';

export { DocsError } from './types.js';

// Docs Manager
export { createDocsManager, type DocsManager } from './docs-manager.js';

// File Tree utilities
export {
  buildFileTree,
  findNode,
  flattenTree,
  getFileMetadata,
  isPathWithinBase,
  normalizePath,
  getParentPath,
  getBaseName,
  fileExists,
  ensureDirectory,
} from './file-tree.js';
