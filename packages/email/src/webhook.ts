/**
 * Email webhook handler utilities
 *
 * Helpers for processing Resend webhook events.
 * Actual database updates should be implemented in your app.
 */

import type {
  ResendWebhookEvent,
  ResendWebhookEventType,
  WebhookHandlerResult,
} from './types.js';

/**
 * Parse a Resend webhook event
 *
 * Extracts common fields and custom headers for tracking.
 *
 * @param event - Raw webhook event from Resend
 * @param customHeaderKey - Custom header key for tracking (e.g., 'X-MyApp-Email-Id')
 * @returns Parsed event data
 */
export function parseResendWebhook(
  event: ResendWebhookEvent,
  customHeaderKey?: string
): WebhookHandlerResult {
  const { type, data } = event;

  // Extract custom ID from headers if key provided
  let customId: string | undefined;
  if (customHeaderKey && data.headers) {
    customId = data.headers[customHeaderKey];
  }

  return {
    handled: true,
    eventType: type,
    emailId: data.email_id,
    customId,
  };
}

/**
 * Check if event type indicates a delivery issue
 */
export function isDeliveryIssue(eventType: ResendWebhookEventType): boolean {
  return eventType === 'email.bounced' || eventType === 'email.complained';
}

/**
 * Check if event type indicates successful delivery
 */
export function isDeliverySuccess(eventType: ResendWebhookEventType): boolean {
  return eventType === 'email.delivered' || eventType === 'email.sent';
}

/**
 * Check if event type indicates user engagement
 */
export function isEngagement(eventType: ResendWebhookEventType): boolean {
  return eventType === 'email.opened' || eventType === 'email.clicked';
}

/**
 * Get bounce type from event data
 */
export function getBounceType(event: ResendWebhookEvent): 'hard' | 'soft' | null {
  if (event.type !== 'email.bounced') return null;
  return event.data.bounce?.type || 'hard';
}

/**
 * Get bounce reason from event data
 */
export function getBounceReason(event: ResendWebhookEvent): string | null {
  if (event.type !== 'email.bounced') return null;
  return event.data.bounce?.message || 'Unknown bounce reason';
}

/**
 * Create a webhook handler with callbacks
 *
 * @example
 * const handler = createWebhookHandler({
 *   onDelivered: async (emailId) => updateStatus(emailId, 'delivered'),
 *   onBounced: async (emailId, type, reason) => handleBounce(emailId, type, reason),
 *   onOpened: async (emailId) => recordOpen(emailId),
 * });
 *
 * app.post('/webhook/resend', async (req, res) => {
 *   await handler(req.body);
 *   res.json({ received: true });
 * });
 */
export function createWebhookHandler(callbacks: {
  onSent?: (emailId: string, customId?: string) => Promise<void>;
  onDelivered?: (emailId: string, customId?: string) => Promise<void>;
  onOpened?: (emailId: string, customId?: string) => Promise<void>;
  onClicked?: (emailId: string, customId?: string) => Promise<void>;
  onBounced?: (
    emailId: string,
    bounceType: 'hard' | 'soft',
    reason: string,
    customId?: string
  ) => Promise<void>;
  onComplained?: (emailId: string, customId?: string) => Promise<void>;
  customHeaderKey?: string;
}) {
  const { customHeaderKey } = callbacks;

  return async function handleWebhook(
    event: ResendWebhookEvent
  ): Promise<WebhookHandlerResult> {
    const parsed = parseResendWebhook(event, customHeaderKey);
    const { eventType, emailId, customId } = parsed;

    if (!emailId) {
      return { ...parsed, handled: false, error: 'No email ID in event' };
    }

    try {
      switch (eventType) {
        case 'email.sent':
          await callbacks.onSent?.(emailId, customId);
          break;

        case 'email.delivered':
          await callbacks.onDelivered?.(emailId, customId);
          break;

        case 'email.opened':
          await callbacks.onOpened?.(emailId, customId);
          break;

        case 'email.clicked':
          await callbacks.onClicked?.(emailId, customId);
          break;

        case 'email.bounced':
          const bounceType = getBounceType(event) || 'hard';
          const reason = getBounceReason(event) || 'Unknown';
          await callbacks.onBounced?.(emailId, bounceType, reason, customId);
          break;

        case 'email.complained':
          await callbacks.onComplained?.(emailId, customId);
          break;

        default:
          return { ...parsed, handled: false, error: `Unknown event type: ${eventType}` };
      }

      return parsed;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Handler error';
      return { ...parsed, handled: false, error: message };
    }
  };
}
