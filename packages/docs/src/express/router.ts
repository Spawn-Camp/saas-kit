/**
 * Express Router for Documentation API
 *
 * Provides REST API endpoints for documentation management.
 */

import { Router, type Request, type Response, type NextFunction } from 'express';
import type { DocsManager } from '../docs-manager.js';
import { DocsError } from '../types.js';

export interface DocsRouterOptions {
  /** Docs manager instance */
  manager: DocsManager;
  /** Optional middleware for authentication */
  authMiddleware?: (req: Request, res: Response, next: NextFunction) => void;
  /** Optional callback for audit logging */
  onAction?: (action: string, path: string, user?: { id?: string; name?: string }) => void;
}

/**
 * Create Express router for docs API
 */
export function createDocsRouter(options: DocsRouterOptions): Router {
  const { manager, authMiddleware, onAction } = options;
  const router = Router();

  // Apply auth middleware if provided
  if (authMiddleware) {
    router.use(authMiddleware);
  }

  // Error handler helper
  function handleError(res: Response, error: unknown) {
    if (error instanceof DocsError) {
      const statusMap: Record<string, number> = {
        FILE_NOT_FOUND: 404,
        DIRECTORY_NOT_FOUND: 404,
        FILE_EXISTS: 409,
        INVALID_PATH: 400,
        PERMISSION_DENIED: 403,
        HISTORY_NOT_FOUND: 404,
        DRAFT_NOT_FOUND: 404,
      };
      return res.status(statusMap[error.code] || 400).json({
        error: error.code,
        message: error.message,
        path: error.path,
      });
    }

    console.error('Docs API error:', error);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }

  // Get user from request (customize based on your auth)
  function getUser(req: Request): { id?: string; name?: string } | undefined {
    const user = (req as any).user;
    if (user) {
      return { id: user.id || user.userId, name: user.name || user.email };
    }
    return undefined;
  }

  // Log action
  function logAction(action: string, path: string, req: Request) {
    if (onAction) {
      onAction(action, path, getUser(req));
    }
  }

  // ============================================================================
  // File Tree
  // ============================================================================

  /**
   * GET /tree
   * Get the file tree
   */
  router.get('/tree', async (req: Request, res: Response) => {
    try {
      const tree = await manager.getFileTree();
      res.json({
        root: tree,
        basePath: manager.getBasePath(),
      });
    } catch (error) {
      handleError(res, error);
    }
  });

  // ============================================================================
  // Document CRUD
  // ============================================================================

  /**
   * GET /documents/:path
   * Read a document (path is URL-encoded)
   */
  router.get('/documents/*', async (req: Request, res: Response) => {
    try {
      const docPath = req.params[0];
      const document = await manager.readDocument(docPath);
      const draft = await manager.getDraft(docPath);

      res.json({
        document,
        draft,
        hasUnsavedChanges: draft !== null,
      });
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * PUT /documents/:path
   * Save a document
   */
  router.put('/documents/*', async (req: Request, res: Response) => {
    try {
      const docPath = req.params[0];
      const { content, createDirectories = true } = req.body;

      if (typeof content !== 'string') {
        return res.status(400).json({
          error: 'INVALID_INPUT',
          message: 'Content is required and must be a string',
        });
      }

      const result = await manager.saveDocument(
        { path: docPath, content, createDirectories },
        getUser(req)
      );

      logAction('save', docPath, req);

      res.json({
        success: true,
        path: docPath,
        ...result,
      });
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * POST /documents
   * Create a new document
   */
  router.post('/documents', async (req: Request, res: Response) => {
    try {
      const { path: docPath, content = '', createDirectories = true } = req.body;

      if (!docPath) {
        return res.status(400).json({
          error: 'INVALID_INPUT',
          message: 'Path is required',
        });
      }

      const result = await manager.saveDocument(
        { path: docPath, content, createDirectories },
        getUser(req)
      );

      logAction('create', docPath, req);

      res.status(201).json({
        success: true,
        path: docPath,
        ...result,
      });
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * DELETE /documents/:path
   * Delete a document
   */
  router.delete('/documents/*', async (req: Request, res: Response) => {
    try {
      const docPath = req.params[0];
      await manager.deleteDocument(docPath);

      logAction('delete', docPath, req);

      res.json({ success: true, path: docPath });
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * POST /documents/move
   * Move/rename a document
   */
  router.post('/documents/move', async (req: Request, res: Response) => {
    try {
      const { oldPath, newPath } = req.body;

      if (!oldPath || !newPath) {
        return res.status(400).json({
          error: 'INVALID_INPUT',
          message: 'oldPath and newPath are required',
        });
      }

      await manager.moveDocument(oldPath, newPath);

      logAction('move', `${oldPath} -> ${newPath}`, req);

      res.json({ success: true, oldPath, newPath });
    } catch (error) {
      handleError(res, error);
    }
  });

  // ============================================================================
  // Directory Operations
  // ============================================================================

  /**
   * POST /directories
   * Create a directory
   */
  router.post('/directories', async (req: Request, res: Response) => {
    try {
      const { path: dirPath } = req.body;

      if (!dirPath) {
        return res.status(400).json({
          error: 'INVALID_INPUT',
          message: 'Path is required',
        });
      }

      await manager.createDirectory(dirPath);

      logAction('create_dir', dirPath, req);

      res.status(201).json({ success: true, path: dirPath });
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * DELETE /directories/:path
   * Delete a directory
   */
  router.delete('/directories/*', async (req: Request, res: Response) => {
    try {
      const dirPath = req.params[0];
      await manager.deleteDirectory(dirPath);

      logAction('delete_dir', dirPath, req);

      res.json({ success: true, path: dirPath });
    } catch (error) {
      handleError(res, error);
    }
  });

  // ============================================================================
  // History
  // ============================================================================

  /**
   * GET /history/:path
   * Get document history
   */
  router.get('/history/*', async (req: Request, res: Response) => {
    try {
      const docPath = req.params[0];
      const limit = parseInt(req.query.limit as string) || 20;

      const history = await manager.getHistory(docPath, limit);
      res.json(history);
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * GET /history/:path/:historyId
   * Get specific history entry
   */
  router.get('/history/:historyId/*', async (req: Request, res: Response) => {
    try {
      const historyId = req.params.historyId;
      const docPath = req.params[0];

      const entry = await manager.getHistoryEntry(docPath, historyId);
      res.json(entry);
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * POST /history/:path/:historyId/restore
   * Restore from history
   */
  router.post('/history/:historyId/restore/*', async (req: Request, res: Response) => {
    try {
      const historyId = req.params.historyId;
      const docPath = req.params[0];

      const result = await manager.restoreFromHistory(docPath, historyId, getUser(req));

      logAction('restore', `${docPath} from ${historyId}`, req);

      res.json({
        success: true,
        path: docPath,
        ...result,
      });
    } catch (error) {
      handleError(res, error);
    }
  });

  // ============================================================================
  // Drafts
  // ============================================================================

  /**
   * PUT /drafts/:path
   * Save a draft (autosave)
   */
  router.put('/drafts/*', async (req: Request, res: Response) => {
    try {
      const docPath = req.params[0];
      const { content } = req.body;

      if (typeof content !== 'string') {
        return res.status(400).json({
          error: 'INVALID_INPUT',
          message: 'Content is required',
        });
      }

      const user = getUser(req);
      const draft = await manager.saveDraft(docPath, content, user?.id);

      res.json({ success: true, draft });
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * GET /drafts/:path
   * Get a draft
   */
  router.get('/drafts/*', async (req: Request, res: Response) => {
    try {
      const docPath = req.params[0];
      const draft = await manager.getDraft(docPath);

      if (!draft) {
        return res.status(404).json({
          error: 'DRAFT_NOT_FOUND',
          message: 'No draft found for this document',
        });
      }

      res.json(draft);
    } catch (error) {
      handleError(res, error);
    }
  });

  /**
   * DELETE /drafts/:path
   * Discard a draft
   */
  router.delete('/drafts/*', async (req: Request, res: Response) => {
    try {
      const docPath = req.params[0];
      await manager.deleteDraft(docPath);

      res.json({ success: true, path: docPath });
    } catch (error) {
      handleError(res, error);
    }
  });

  // ============================================================================
  // Search
  // ============================================================================

  /**
   * GET /search
   * Search documents
   */
  router.get('/search', async (req: Request, res: Response) => {
    try {
      const query = req.query.q as string;

      if (!query) {
        return res.status(400).json({
          error: 'INVALID_INPUT',
          message: 'Query parameter "q" is required',
        });
      }

      const results = await manager.search({
        query,
        namesOnly: req.query.namesOnly === 'true',
        caseSensitive: req.query.caseSensitive === 'true',
        limit: parseInt(req.query.limit as string) || 20,
      });

      res.json({ results, total: results.length });
    } catch (error) {
      handleError(res, error);
    }
  });

  return router;
}
