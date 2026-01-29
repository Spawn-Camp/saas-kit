/**
 * Documentation Manager
 *
 * Core functionality for managing documentation files.
 */

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import type {
  Document,
  DocumentDraft,
  DocumentHistory,
  HistoryEntry,
  FileNode,
  DocsManagerOptions,
  SaveDocumentInput,
  SearchOptions,
  SearchResult,
} from './types.js';
import { DocsError } from './types.js';
import {
  buildFileTree,
  fileExists,
  ensureDirectory,
  isPathWithinBase,
  normalizePath,
} from './file-tree.js';

/**
 * Create a documentation manager
 */
export function createDocsManager(options: DocsManagerOptions) {
  const {
    basePath,
    historyPath = path.join(basePath, '.history'),
    draftsPath = path.join(basePath, '.drafts'),
    maxHistoryEntries = 50,
    extensions = ['.md', '.mdx'],
    ignoreDirs = ['node_modules', '.git', '.history', '.drafts'],
    ignoreFiles = ['.DS_Store', 'Thumbs.db'],
  } = options;

  /**
   * Validate a path is within base directory
   */
  function validatePath(filePath: string): string {
    if (!isPathWithinBase(basePath, filePath)) {
      throw new DocsError('INVALID_PATH', 'Path is outside base directory', filePath);
    }
    return path.resolve(basePath, filePath);
  }

  /**
   * Generate a unique history ID
   */
  function generateHistoryId(): string {
    return crypto.randomBytes(8).toString('hex');
  }

  /**
   * Get history file path for a document
   */
  function getHistoryPath(docPath: string): string {
    const normalizedPath = normalizePath(docPath).replace(/\//g, '__');
    return path.join(historyPath, `${normalizedPath}.json`);
  }

  /**
   * Get draft file path for a document
   */
  function getDraftPath(docPath: string): string {
    const normalizedPath = normalizePath(docPath).replace(/\//g, '__');
    return path.join(draftsPath, `${normalizedPath}.json`);
  }

  /**
   * Get file tree
   */
  async function getFileTree(): Promise<FileNode> {
    await ensureDirectory(basePath);
    return buildFileTree(basePath, { extensions, ignoreDirs, ignoreFiles });
  }

  /**
   * Read a document
   */
  async function readDocument(docPath: string): Promise<Document> {
    const fullPath = validatePath(docPath);

    if (!(await fileExists(fullPath))) {
      throw new DocsError('FILE_NOT_FOUND', `Document not found: ${docPath}`, docPath);
    }

    const content = await fs.readFile(fullPath, 'utf-8');
    const stats = await fs.stat(fullPath);

    // Parse frontmatter if present
    let frontmatter: Record<string, unknown> | undefined;
    let bodyContent = content;

    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (frontmatterMatch) {
      try {
        // Simple YAML-like parsing (key: value)
        frontmatter = {};
        const lines = frontmatterMatch[1].split('\n');
        for (const line of lines) {
          const match = line.match(/^(\w+):\s*(.*)$/);
          if (match) {
            frontmatter[match[1]] = match[2];
          }
        }
        bodyContent = frontmatterMatch[2];
      } catch {
        // Ignore parsing errors
      }
    }

    return {
      path: docPath,
      name: path.basename(docPath),
      content,
      modifiedAt: stats.mtime.toISOString(),
      createdAt: stats.birthtime.toISOString(),
      frontmatter,
    };
  }

  /**
   * Save a document
   */
  async function saveDocument(
    input: SaveDocumentInput,
    user?: { id?: string; name?: string }
  ): Promise<{ historyId: string; modifiedAt: string }> {
    const { path: docPath, content, createDirectories = true } = input;
    const fullPath = validatePath(docPath);

    // Ensure parent directory exists
    if (createDirectories) {
      await ensureDirectory(path.dirname(fullPath));
    }

    // Read existing content for history
    let existingContent: string | undefined;
    if (await fileExists(fullPath)) {
      existingContent = await fs.readFile(fullPath, 'utf-8');
    }

    // Save history entry if content changed
    let historyId = '';
    if (existingContent !== undefined && existingContent !== content) {
      historyId = await addHistoryEntry(docPath, existingContent, user);
    }

    // Write the file
    await fs.writeFile(fullPath, content, 'utf-8');

    // Clear any draft
    await deleteDraft(docPath);

    const stats = await fs.stat(fullPath);

    return {
      historyId,
      modifiedAt: stats.mtime.toISOString(),
    };
  }

  /**
   * Delete a document
   */
  async function deleteDocument(docPath: string): Promise<void> {
    const fullPath = validatePath(docPath);

    if (!(await fileExists(fullPath))) {
      throw new DocsError('FILE_NOT_FOUND', `Document not found: ${docPath}`, docPath);
    }

    await fs.unlink(fullPath);

    // Also clean up history and drafts
    const historyFile = getHistoryPath(docPath);
    const draftFile = getDraftPath(docPath);

    if (await fileExists(historyFile)) {
      await fs.unlink(historyFile);
    }
    if (await fileExists(draftFile)) {
      await fs.unlink(draftFile);
    }
  }

  /**
   * Move/rename a document
   */
  async function moveDocument(oldPath: string, newPath: string): Promise<void> {
    const fullOldPath = validatePath(oldPath);
    const fullNewPath = validatePath(newPath);

    if (!(await fileExists(fullOldPath))) {
      throw new DocsError('FILE_NOT_FOUND', `Document not found: ${oldPath}`, oldPath);
    }

    if (await fileExists(fullNewPath)) {
      throw new DocsError('FILE_EXISTS', `Document already exists: ${newPath}`, newPath);
    }

    // Ensure parent directory exists
    await ensureDirectory(path.dirname(fullNewPath));

    // Move the file
    await fs.rename(fullOldPath, fullNewPath);

    // Move history
    const oldHistoryFile = getHistoryPath(oldPath);
    const newHistoryFile = getHistoryPath(newPath);
    if (await fileExists(oldHistoryFile)) {
      await fs.rename(oldHistoryFile, newHistoryFile);
    }

    // Move draft
    const oldDraftFile = getDraftPath(oldPath);
    const newDraftFile = getDraftPath(newPath);
    if (await fileExists(oldDraftFile)) {
      await fs.rename(oldDraftFile, newDraftFile);
    }
  }

  /**
   * Create a new directory
   */
  async function createDirectory(dirPath: string): Promise<void> {
    const fullPath = validatePath(dirPath);
    await ensureDirectory(fullPath);
  }

  /**
   * Delete a directory (must be empty)
   */
  async function deleteDirectory(dirPath: string): Promise<void> {
    const fullPath = validatePath(dirPath);

    if (!(await fileExists(fullPath))) {
      throw new DocsError('DIRECTORY_NOT_FOUND', `Directory not found: ${dirPath}`, dirPath);
    }

    await fs.rmdir(fullPath);
  }

  // ============================================================================
  // History Management
  // ============================================================================

  /**
   * Add a history entry
   */
  async function addHistoryEntry(
    docPath: string,
    content: string,
    user?: { id?: string; name?: string }
  ): Promise<string> {
    await ensureDirectory(historyPath);

    const historyFile = getHistoryPath(docPath);
    let history: HistoryEntry[] = [];

    // Load existing history
    if (await fileExists(historyFile)) {
      const data = await fs.readFile(historyFile, 'utf-8');
      history = JSON.parse(data);
    }

    // Add new entry
    const entry: HistoryEntry = {
      id: generateHistoryId(),
      path: docPath,
      content,
      savedAt: new Date().toISOString(),
      userId: user?.id,
      userName: user?.name,
    };

    history.unshift(entry);

    // Trim to max entries
    if (history.length > maxHistoryEntries) {
      history = history.slice(0, maxHistoryEntries);
    }

    await fs.writeFile(historyFile, JSON.stringify(history, null, 2));

    return entry.id;
  }

  /**
   * Get document history
   */
  async function getHistory(docPath: string, limit = 20): Promise<DocumentHistory> {
    const historyFile = getHistoryPath(docPath);

    if (!(await fileExists(historyFile))) {
      return { path: docPath, entries: [], total: 0 };
    }

    const data = await fs.readFile(historyFile, 'utf-8');
    const entries: HistoryEntry[] = JSON.parse(data);

    return {
      path: docPath,
      entries: entries.slice(0, limit),
      total: entries.length,
    };
  }

  /**
   * Get a specific history entry
   */
  async function getHistoryEntry(docPath: string, historyId: string): Promise<HistoryEntry> {
    const history = await getHistory(docPath, maxHistoryEntries);
    const entry = history.entries.find((e) => e.id === historyId);

    if (!entry) {
      throw new DocsError('HISTORY_NOT_FOUND', `History entry not found: ${historyId}`, docPath);
    }

    return entry;
  }

  /**
   * Restore from history
   */
  async function restoreFromHistory(
    docPath: string,
    historyId: string,
    user?: { id?: string; name?: string }
  ): Promise<{ historyId: string; modifiedAt: string }> {
    const entry = await getHistoryEntry(docPath, historyId);
    return saveDocument({ path: docPath, content: entry.content }, user);
  }

  // ============================================================================
  // Draft Management
  // ============================================================================

  /**
   * Save a draft
   */
  async function saveDraft(
    docPath: string,
    content: string,
    userId?: string
  ): Promise<DocumentDraft> {
    await ensureDirectory(draftsPath);

    const draft: DocumentDraft = {
      path: docPath,
      content,
      savedAt: new Date().toISOString(),
      userId,
    };

    const draftFile = getDraftPath(docPath);
    await fs.writeFile(draftFile, JSON.stringify(draft, null, 2));

    return draft;
  }

  /**
   * Get a draft
   */
  async function getDraft(docPath: string): Promise<DocumentDraft | null> {
    const draftFile = getDraftPath(docPath);

    if (!(await fileExists(draftFile))) {
      return null;
    }

    const data = await fs.readFile(draftFile, 'utf-8');
    return JSON.parse(data);
  }

  /**
   * Delete a draft
   */
  async function deleteDraft(docPath: string): Promise<void> {
    const draftFile = getDraftPath(docPath);
    if (await fileExists(draftFile)) {
      await fs.unlink(draftFile);
    }
  }

  // ============================================================================
  // Search
  // ============================================================================

  /**
   * Search documents
   */
  async function search(options: SearchOptions): Promise<SearchResult[]> {
    const { query, namesOnly = false, caseSensitive = false, limit = 20 } = options;

    const tree = await getFileTree();
    const results: SearchResult[] = [];

    const searchQuery = caseSensitive ? query : query.toLowerCase();

    async function searchNode(node: FileNode): Promise<void> {
      if (node.type === 'file') {
        const name = caseSensitive ? node.name : node.name.toLowerCase();

        // Name match
        const nameMatches = name.includes(searchQuery);

        if (namesOnly) {
          if (nameMatches) {
            results.push({
              path: node.path,
              name: node.name,
              matches: [],
              score: 1,
            });
          }
          return;
        }

        // Content search
        const fullPath = path.join(basePath, node.path);
        const content = await fs.readFile(fullPath, 'utf-8');
        const lines = content.split('\n');
        const matches: Array<{ line: number; content: string }> = [];

        for (let i = 0; i < lines.length; i++) {
          const line = caseSensitive ? lines[i] : lines[i].toLowerCase();
          if (line.includes(searchQuery)) {
            matches.push({
              line: i + 1,
              content: lines[i].trim().slice(0, 200),
            });
          }
        }

        if (nameMatches || matches.length > 0) {
          results.push({
            path: node.path,
            name: node.name,
            matches,
            score: nameMatches ? matches.length + 10 : matches.length,
          });
        }
      } else if (node.children) {
        for (const child of node.children) {
          await searchNode(child);
          if (results.length >= limit) break;
        }
      }
    }

    await searchNode(tree);

    // Sort by score descending
    results.sort((a, b) => b.score - a.score);

    return results.slice(0, limit);
  }

  return {
    // File tree
    getFileTree,

    // Document CRUD
    readDocument,
    saveDocument,
    deleteDocument,
    moveDocument,

    // Directory operations
    createDirectory,
    deleteDirectory,

    // History
    getHistory,
    getHistoryEntry,
    restoreFromHistory,

    // Drafts
    saveDraft,
    getDraft,
    deleteDraft,

    // Search
    search,

    // Config access
    getBasePath: () => basePath,
    getHistoryPath: () => historyPath,
    getDraftsPath: () => draftsPath,
  };
}

export type DocsManager = ReturnType<typeof createDocsManager>;
