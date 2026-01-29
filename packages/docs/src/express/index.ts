/**
 * Express integration for @spawncamp/docs
 *
 * @example
 * ```typescript
 * import { createDocsManager } from '@spawncamp/docs';
 * import { createDocsRouter } from '@spawncamp/docs/express';
 *
 * const manager = createDocsManager({
 *   basePath: './docs',
 * });
 *
 * app.use('/api/admin/docs', createDocsRouter({
 *   manager,
 *   authMiddleware: requireAdmin,
 *   onAction: (action, path, user) => {
 *     auditLog.write({ action, path, userId: user?.id });
 *   },
 * }));
 * ```
 */

export { createDocsRouter, type DocsRouterOptions } from './router.js';
