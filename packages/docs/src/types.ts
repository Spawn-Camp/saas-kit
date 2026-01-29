/**
 * Types for the Documentation System
 */

// ============================================================================
// File Tree Types
// ============================================================================

/**
 * Type of file tree node
 */
export type FileNodeType = 'file' | 'directory';

/**
 * Node in the file tree
 */
export interface FileNode {
  name: string;
  path: string;
  type: FileNodeType;
  children?: FileNode[];
  /** Last modified time */
  modifiedAt?: string;
  /** File size in bytes */
  size?: number;
}

/**
 * File metadata
 */
export interface FileMetadata {
  path: string;
  name: string;
  size: number;
  modifiedAt: string;
  createdAt: string;
  isDirectory: boolean;
}

// ============================================================================
// Document Types
// ============================================================================

/**
 * Document content with metadata
 */
export interface Document {
  path: string;
  name: string;
  content: string;
  modifiedAt: string;
  createdAt: string;
  /** Optional frontmatter parsed from markdown */
  frontmatter?: Record<string, unknown>;
}

/**
 * Document draft (autosave)
 */
export interface DocumentDraft {
  path: string;
  content: string;
  savedAt: string;
  userId?: string;
}

/**
 * Input for creating/updating a document
 */
export interface SaveDocumentInput {
  path: string;
  content: string;
  /** Create directories if they don't exist */
  createDirectories?: boolean;
}

// ============================================================================
// History Types
// ============================================================================

/**
 * Single edit history entry
 */
export interface HistoryEntry {
  id: string;
  path: string;
  content: string;
  savedAt: string;
  userId?: string;
  userName?: string;
  /** Brief description of changes */
  changeDescription?: string;
}

/**
 * Edit history for a document
 */
export interface DocumentHistory {
  path: string;
  entries: HistoryEntry[];
  /** Total number of entries (may be more than returned) */
  total: number;
}

// ============================================================================
// API Types
// ============================================================================

/**
 * Response for file tree listing
 */
export interface FileTreeResponse {
  root: FileNode;
  basePath: string;
}

/**
 * Response for document read
 */
export interface ReadDocumentResponse {
  document: Document;
  draft?: DocumentDraft;
  hasUnsavedChanges: boolean;
}

/**
 * Response for save operation
 */
export interface SaveDocumentResponse {
  success: boolean;
  path: string;
  modifiedAt: string;
  historyId?: string;
}

/**
 * Input for move/rename operation
 */
export interface MoveDocumentInput {
  oldPath: string;
  newPath: string;
}

/**
 * Options for creating the docs manager
 */
export interface DocsManagerOptions {
  /** Base directory for docs */
  basePath: string;
  /** Directory for storing history */
  historyPath?: string;
  /** Directory for storing drafts */
  draftsPath?: string;
  /** Maximum history entries to keep per file */
  maxHistoryEntries?: number;
  /** File extensions to include (default: ['.md', '.mdx']) */
  extensions?: string[];
  /** Directories to ignore */
  ignoreDirs?: string[];
  /** Files to ignore */
  ignoreFiles?: string[];
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * Error codes for docs operations
 */
export type DocsErrorCode =
  | 'FILE_NOT_FOUND'
  | 'DIRECTORY_NOT_FOUND'
  | 'FILE_EXISTS'
  | 'INVALID_PATH'
  | 'PERMISSION_DENIED'
  | 'HISTORY_NOT_FOUND'
  | 'DRAFT_NOT_FOUND';

/**
 * Custom error for docs operations
 */
export class DocsError extends Error {
  constructor(
    public code: DocsErrorCode,
    message: string,
    public path?: string
  ) {
    super(message);
    this.name = 'DocsError';
  }
}

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Search result
 */
export interface SearchResult {
  path: string;
  name: string;
  /** Matching line content */
  matches: Array<{
    line: number;
    content: string;
  }>;
  /** Relevance score */
  score: number;
}

/**
 * Search options
 */
export interface SearchOptions {
  query: string;
  /** Search in file names only */
  namesOnly?: boolean;
  /** Case sensitive search */
  caseSensitive?: boolean;
  /** Maximum results */
  limit?: number;
}
