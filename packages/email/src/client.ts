/**
 * Email client wrapper for Resend
 *
 * Provides a consistent interface with:
 * - Optional initialization (emails disabled if no API key)
 * - Default sender configuration
 * - Simple send interface
 */

import type {
  EmailClientConfig,
  SendEmailOptions,
  SendEmailResult,
} from './types.js';

// Resend client type (optional peer dependency)
type ResendClient = {
  emails: {
    send: (options: {
      from: string;
      to: string;
      subject: string;
      html: string;
      text?: string;
      replyTo?: string;
      headers?: Record<string, string>;
      tags?: Array<{ name: string; value: string }>;
    }) => Promise<{ data?: { id?: string }; error?: { message?: string } }>;
  };
};

/**
 * Create an email client with Resend
 */
export function createEmailClient(config: EmailClientConfig) {
  const {
    apiKey,
    defaultFromEmail,
    defaultFromName,
    replyTo: defaultReplyTo,
    baseUrl = '',
  } = config;

  let resend: ResendClient | null = null;

  // Initialize Resend if API key provided
  if (apiKey) {
    try {
      // Dynamic import to handle optional peer dependency
      const { Resend } = require('resend');
      resend = new Resend(apiKey);
    } catch {
      console.warn('Resend package not installed - email functionality disabled');
    }
  } else {
    console.log('No email API key provided - email functionality disabled');
  }

  /**
   * Check if email sending is enabled
   */
  function isEnabled(): boolean {
    return resend !== null;
  }

  /**
   * Send an email
   */
  async function send(options: SendEmailOptions): Promise<SendEmailResult> {
    if (!resend) {
      console.log(`Email disabled - skipping send to ${options.to}`);
      return { success: false, error: 'Email service not configured' };
    }

    const fromName = options.fromName || defaultFromName;
    const fromEmail = options.from || defaultFromEmail;
    const from = `${fromName} <${fromEmail}>`;

    try {
      const result = await resend.emails.send({
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        replyTo: options.replyTo || defaultReplyTo,
        headers: options.headers,
        tags: options.tags,
      });

      if (result.error) {
        return { success: false, error: result.error.message };
      }

      return {
        success: true,
        messageId: result.data?.id,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send email';
      console.error('Email send failed:', message);
      return { success: false, error: message };
    }
  }

  /**
   * Send a simple text email
   */
  async function sendSimple(
    to: string,
    subject: string,
    text: string,
    options?: Partial<SendEmailOptions>
  ): Promise<SendEmailResult> {
    return send({
      to,
      subject,
      html: `<pre style="font-family: sans-serif; white-space: pre-wrap;">${text}</pre>`,
      text,
      ...options,
    });
  }

  return {
    isEnabled,
    send,
    sendSimple,
    baseUrl,
    defaultFromEmail,
    defaultFromName,
  };
}

export type EmailClient = ReturnType<typeof createEmailClient>;
