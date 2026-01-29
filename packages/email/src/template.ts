/**
 * Email template utilities
 *
 * - Merge field rendering ({{field}})
 * - Simple markdown to HTML conversion
 * - Dark theme HTML email builder
 * - CTA button builder
 */

import type { MergeData, EmailHtmlOptions } from './types.js';

/**
 * Render a template string with merge fields
 *
 * Supports {{fieldName}} syntax with optional fallbacks:
 * - {{name}} falls back to "there"
 * - {{expiration_date}} falls back to "soon"
 * - Other fields fall back to empty string
 *
 * @example
 * renderTemplate("Hi {{name}}, welcome to {{org}}!", { name: "Alice", org: "Acme" })
 * // "Hi Alice, welcome to Acme!"
 */
export function renderTemplate(template: string, data: MergeData): string {
  if (!template) return '';

  return template.replace(/\{\{(\w+)\}\}/g, (match, field: string) => {
    const value = data[field];

    // Handle fallbacks for common optional fields
    if (value === undefined || value === null) {
      switch (field) {
        case 'name':
          return 'there';
        case 'expiration_date':
          return 'soon';
        default:
          return '';
      }
    }

    return String(value);
  });
}

/**
 * Convert simple markdown to HTML
 *
 * Supports:
 * - **bold** -> <strong>
 * - *italic* -> <em>
 * - Line breaks -> <br>
 */
export function markdownToHtml(text: string): string {
  if (!text) return '';

  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

/**
 * Build a CTA button HTML
 *
 * Uses accent color (default: peach #ffab91) with dark text for visibility.
 * Returns single-line HTML to avoid markdown conversion issues.
 *
 * @example
 * buildButtonHtml("Take Survey", "https://example.com/survey")
 */
export function buildButtonHtml(
  text: string,
  url: string,
  accentColor = '#ffab91'
): string {
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin: 16px 0 8px 0;"><tr><td align="center"><a href="${url}" style="display: inline-block; padding: 12px 28px; background-color: ${accentColor}; color: #1a1a35; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; box-shadow: 0 2px 4px rgba(255, 171, 145, 0.3);">${text}</a></td></tr></table>`;
}

/**
 * Build dark theme email HTML
 *
 * Design system colors:
 * - Outer background: #1a1a35 (deep indigo)
 * - Card background: #252547 (lighter indigo)
 * - Body text: #e5e5e5 (light gray)
 * - Muted text: #9ca3af
 * - Border: #3a3a5c
 * - Accent/CTA: #ffab91 (peach)
 */
export function buildEmailHtml(options: EmailHtmlOptions): string {
  const {
    body,
    closing = '',
    orgName,
    accentColor = '#ffab91',
    logoUrl,
    unsubscribeLink,
    isPaid = false,
    isTransactional = false,
  } = options;

  // Build header with org logo or styled name
  let headerHtml: string;
  if (logoUrl) {
    headerHtml = `
      <div style="text-align: center; padding-bottom: 16px; border-bottom: 1px solid #3a3a5c; margin-bottom: 16px;">
        <img src="${logoUrl}" alt="${orgName}" style="max-height: 48px; max-width: 200px; display: block; margin: 0 auto;" />
        <p style="margin: 8px 0 0 0; font-size: 12px; color: #9ca3af;">${orgName}</p>
      </div>`;
  } else {
    headerHtml = `
      <div style="text-align: center; padding-bottom: 16px; border-bottom: 1px solid #3a3a5c; margin-bottom: 16px;">
        <span style="font-size: 16px; font-weight: 600; color: ${accentColor};">${orgName}</span>
      </div>`;
  }

  // Build footer parts
  const footerParts: string[] = [];
  footerParts.push(`<span style="color: #9ca3af;">${orgName}</span>`);

  // Add unsubscribe link only for non-transactional emails
  if (!isTransactional && unsubscribeLink) {
    footerParts.push(
      `<a href="${unsubscribeLink}" style="color: #9ca3af; text-decoration: underline;">Unsubscribe</a>`
    );
  }

  // Powered by branding (could be configurable)
  if (!isPaid) {
    footerParts.push(
      `<a href="https://spawncamp.com" style="color: #9ca3af; text-decoration: none;">Powered by SpawnCamp</a>`
    );
  }

  const footerHtml = footerParts.join(' · ');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email from ${orgName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #1a1a35; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #1a1a35; padding: 24px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #252547; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
          <!-- Header -->
          <tr>
            <td style="padding: 24px 24px 0 24px;">
              ${headerHtml}
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 16px 24px; color: #e5e5e5; font-size: 15px; line-height: 1.65;">
              ${markdownToHtml(body)}
            </td>
          </tr>

          <!-- Closing -->
          ${closing ? `
          <tr>
            <td style="padding: 8px 24px 24px 24px; color: #9ca3af; font-size: 15px; line-height: 1.65;">
              ${markdownToHtml(closing)}
            </td>
          </tr>
          ` : ''}

          <!-- Footer -->
          <tr>
            <td style="padding: 16px 24px; border-top: 1px solid #3a3a5c; text-align: center; font-size: 11px;">
              ${footerHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Build a simple white background email template
 *
 * Good for transactional/founder emails where dark theme
 * might be too heavy.
 */
export function buildSimpleEmailHtml(options: {
  body: string;
  signature?: string;
}): string {
  const { body, signature = '' } = options;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px;">
          <!-- Body -->
          <tr>
            <td style="color: #1a1a1a; font-size: 15px; line-height: 1.7;">
              ${body}
            </td>
          </tr>
          ${signature ? `
          <!-- Signature -->
          <tr>
            <td style="padding-top: 24px; color: #1a1a1a; font-size: 15px; line-height: 1.6;">
              ${signature}
            </td>
          </tr>
          ` : ''}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Escape HTML entities in a string
 */
export function escapeHtml(text: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return text.replace(/[&<>"']/g, (char) => entities[char] || char);
}

/**
 * Strip HTML tags from text
 */
export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}
