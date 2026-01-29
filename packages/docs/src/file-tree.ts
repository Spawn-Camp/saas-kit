/**
 * File Tree Utilities
 *
 * Functions for building and manipulating file tree structures.
 */

import fs from 'fs/promises';
import path from 'path';
import type { FileNode, FileMetadata } from './types.js';

/**
 * Build a file tree from a directory
 */
export async function buildFileTree(
  basePath: string,
  options: {
    extensions?: string[];
    ignoreDirs?: string[];
    ignoreFiles?: string[];
    relativeTo?: string;
  } = {}
): Promise<FileNode> {
  const {
    extensions = ['.md', '.mdx'],
    ignoreDirs = ['node_modules', '.git', '.history', '.drafts'],
    ignoreFiles = ['.DS_Store', 'Thumbs.db'],
    relativeTo = basePath,
  } = options;

  const stats = await fs.stat(basePath);
  const name = path.basename(basePath);
  const relativePath = path.relative(relativeTo, basePath) || '.';

  if (stats.isDirectory()) {
    const entries = await fs.readdir(basePath, { withFileTypes: true });
    const children: FileNode[] = [];

    for (const entry of entries) {
      // Skip ignored directories
      if (entry.isDirectory() && ignoreDirs.includes(entry.name)) {
        continue;
      }

      // Skip ignored files
      if (!entry.isDirectory() && ignoreFiles.includes(entry.name)) {
        continue;
      }

      // Skip files with wrong extension
      if (!entry.isDirectory()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (!extensions.includes(ext)) {
          continue;
        }
      }

      const childPath = path.join(basePath, entry.name);
      const childNode = await buildFileTree(childPath, {
        extensions,
        ignoreDirs,
        ignoreFiles,
        relativeTo,
      });

      // Only add directories that have children
      if (childNode.type === 'directory' && (!childNode.children || childNode.children.length === 0)) {
        continue;
      }

      children.push(childNode);
    }

    // Sort: directories first, then by name
    children.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });

    return {
      name,
      path: relativePath,
      type: 'directory',
      children,
      modifiedAt: stats.mtime.toISOString(),
    };
  } else {
    return {
      name,
      path: relativePath,
      type: 'file',
      size: stats.size,
      modifiedAt: stats.mtime.toISOString(),
    };
  }
}

/**
 * Find a node in the file tree by path
 */
export function findNode(root: FileNode, targetPath: string): FileNode | null {
  const normalizedTarget = targetPath.replace(/\\/g, '/');
  const normalizedRoot = root.path.replace(/\\/g, '/');

  if (normalizedRoot === normalizedTarget) {
    return root;
  }

  if (root.children) {
    for (const child of root.children) {
      const found = findNode(child, targetPath);
      if (found) return found;
    }
  }

  return null;
}

/**
 * Flatten file tree to list of file paths
 */
export function flattenTree(root: FileNode): string[] {
  const files: string[] = [];

  function traverse(node: FileNode) {
    if (node.type === 'file') {
      files.push(node.path);
    }
    if (node.children) {
      for (const child of node.children) {
        traverse(child);
      }
    }
  }

  traverse(root);
  return files;
}

/**
 * Get file metadata
 */
export async function getFileMetadata(filePath: string): Promise<FileMetadata> {
  const stats = await fs.stat(filePath);
  return {
    path: filePath,
    name: path.basename(filePath),
    size: stats.size,
    modifiedAt: stats.mtime.toISOString(),
    createdAt: stats.birthtime.toISOString(),
    isDirectory: stats.isDirectory(),
  };
}

/**
 * Check if a path is within the base directory (security check)
 */
export function isPathWithinBase(basePath: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(basePath);
  const resolvedTarget = path.resolve(basePath, targetPath);
  return resolvedTarget.startsWith(resolvedBase);
}

/**
 * Normalize a file path for consistent handling
 */
export function normalizePath(filePath: string): string {
  return filePath.replace(/\\/g, '/');
}

/**
 * Get parent directory path
 */
export function getParentPath(filePath: string): string {
  return path.dirname(filePath);
}

/**
 * Get file name without extension
 */
export function getBaseName(filePath: string): string {
  return path.basename(filePath, path.extname(filePath));
}

/**
 * Check if file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensure directory exists (create if needed)
 */
export async function ensureDirectory(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}
