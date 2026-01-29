/**
 * @spawncamp/email - Email utilities with Resend integration
 *
 * Features:
 * - Resend client wrapper with optional initialization
 * - Template rendering with {{merge_fields}}
 * - Dark theme HTML email builder
 * - Secure token generation
 * - Webhook handling utilities
 *
 * @example Basic usage
 * ```typescript
 * import { createEmailClient, buildEmailHtml, renderTemplate } from '@spawncamp/email';
 *
 * const email = createEmailClient({
 *   apiKey: process.env.RESEND_API_KEY,
 *   defaultFromEmail: 'hello@myapp.com',
 *   defaultFromName: 'MyApp',
 * });
 *
 * const body = renderTemplate('Hi {{name}}, welcome!', { name: 'Alice' });
 * const html = buildEmailHtml({
 *   body,
 *   closing: 'Best regards,\nThe Team',
 *   orgName: 'MyApp',
 * });
 *
 * await email.send({
 *   to: 'user@example.com',
 *   subject: 'Welcome!',
 *   html,
 * });
 * ```
 */

// Types
export type {
  EmailClientConfig,
  SendEmailOptions,
  SendEmailResult,
  EmailTemplateConfig,
  EmailHtmlOptions,
  MergeData,
  ResendWebhookEvent,
  ResendWebhookEventType,
  WebhookHandlerResult,
} from './types.js';

// Client
export { createEmailClient, type EmailClient } from './client.js';

// Templates
export {
  renderTemplate,
  markdownToHtml,
  buildButtonHtml,
  buildEmailHtml,
  buildSimpleEmailHtml,
  escapeHtml,
  stripHtml,
} from './template.js';

// Tokens
export {
  generateUnsubscribeToken,
  generateActionToken,
  generateVerificationCode,
  generateWebhookSignature,
  verifyWebhookSignature,
  generateExpiringToken,
  validateExpiringToken,
} from './tokens.js';

// Webhooks
export {
  parseResendWebhook,
  isDeliveryIssue,
  isDeliverySuccess,
  isEngagement,
  getBounceType,
  getBounceReason,
  createWebhookHandler,
} from './webhook.js';
