/**
 * Email package types
 */

/**
 * Configuration for email client
 */
export interface EmailClientConfig {
  /** Resend API key (optional - emails disabled if not set) */
  apiKey?: string;

  /** Default sender email */
  defaultFromEmail: string;

  /** Default sender name */
  defaultFromName: string;

  /** Reply-to email address */
  replyTo?: string;

  /** Base URL for links in emails */
  baseUrl?: string;
}

/**
 * Email send options
 */
export interface SendEmailOptions {
  /** Recipient email address */
  to: string;

  /** Email subject */
  subject: string;

  /** HTML body */
  html: string;

  /** Plain text body (optional, recommended for deliverability) */
  text?: string;

  /** Override sender email */
  from?: string;

  /** Override sender name */
  fromName?: string;

  /** Override reply-to */
  replyTo?: string;

  /** Custom headers */
  headers?: Record<string, string>;

  /** Tags for tracking */
  tags?: Array<{ name: string; value: string }>;
}

/**
 * Result of sending an email
 */
export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Email template configuration
 */
export interface EmailTemplateConfig {
  /** Organization/app name */
  orgName: string;

  /** Accent color (hex, default: #ffab91) */
  accentColor?: string;

  /** Logo URL (optional) */
  logoUrl?: string;

  /** Unsubscribe link (optional, not shown for transactional) */
  unsubscribeLink?: string;

  /** Whether this is a transactional email (no unsubscribe) */
  isTransactional?: boolean;

  /** Whether org is on paid plan (affects branding) */
  isPaid?: boolean;
}

/**
 * Email HTML builder options
 */
export interface EmailHtmlOptions extends EmailTemplateConfig {
  /** Main body content (supports simple markdown) */
  body: string;

  /** Closing/signature section */
  closing?: string;

  /** Preview text (shown in inbox) */
  previewText?: string;
}

/**
 * Merge data for template rendering
 */
export type MergeData = Record<string, string | number | boolean | null | undefined>;

/**
 * Resend webhook event types
 */
export type ResendWebhookEventType =
  | 'email.sent'
  | 'email.delivered'
  | 'email.opened'
  | 'email.clicked'
  | 'email.bounced'
  | 'email.complained';

/**
 * Resend webhook event data
 */
export interface ResendWebhookEvent {
  type: ResendWebhookEventType;
  data: {
    email_id?: string;
    from?: string;
    to?: string[];
    subject?: string;
    created_at?: string;
    headers?: Record<string, string>;
    bounce?: {
      message?: string;
      type?: 'hard' | 'soft';
    };
    [key: string]: unknown;
  };
}

/**
 * Webhook handler result
 */
export interface WebhookHandlerResult {
  handled: boolean;
  eventType: ResendWebhookEventType;
  emailId?: string;
  customId?: string;
  error?: string;
}
