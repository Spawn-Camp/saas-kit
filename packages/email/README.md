# @spawncamp/email

Email utilities with Resend integration, template rendering, and dark theme HTML builder.

## Features

- **Resend client wrapper** - Optional initialization, emails disabled gracefully if no API key
- **Template rendering** - `{{merge_fields}}` with fallbacks for common fields
- **Dark theme HTML builder** - Beautiful email templates matching SpawnCamp design system
- **Secure tokens** - Unsubscribe tokens, action tokens, verification codes
- **Webhook handling** - Parse and handle Resend webhook events

## Installation

```bash
npm install @spawncamp/email
npm install resend  # peer dependency (optional)
```

## Quick Start

```typescript
import {
  createEmailClient,
  buildEmailHtml,
  renderTemplate,
  buildButtonHtml,
} from '@spawncamp/email';

// Create email client
const email = createEmailClient({
  apiKey: process.env.RESEND_API_KEY,  // optional - emails disabled if not set
  defaultFromEmail: 'hello@myapp.com',
  defaultFromName: 'MyApp',
});

// Build email content
const body = renderTemplate(
  'Hi {{name}},\n\nWelcome to **{{org}}**!',
  { name: 'Alice', org: 'MyApp' }
);

// Add CTA button
const bodyWithButton = body + buildButtonHtml('Get Started', 'https://myapp.com/dashboard');

// Build full HTML email
const html = buildEmailHtml({
  body: bodyWithButton,
  closing: 'Best regards,\nThe MyApp Team',
  orgName: 'MyApp',
  accentColor: '#6366f1',
});

// Send it
await email.send({
  to: 'alice@example.com',
  subject: 'Welcome to MyApp!',
  html,
  text: body, // Plain text fallback
});
```

## API Reference

### Email Client

```typescript
import { createEmailClient } from '@spawncamp/email';

const email = createEmailClient({
  apiKey: process.env.RESEND_API_KEY,
  defaultFromEmail: 'hello@myapp.com',
  defaultFromName: 'MyApp',
  replyTo: 'support@myapp.com',  // optional
  baseUrl: 'https://myapp.com',  // optional, for building links
});

// Check if email is enabled
if (email.isEnabled()) {
  await email.send({ to, subject, html });
}

// Simple text email
await email.sendSimple('user@example.com', 'Test', 'Hello world!');
```

### Template Rendering

```typescript
import { renderTemplate, markdownToHtml } from '@spawncamp/email';

// Merge fields with {{}} syntax
renderTemplate('Hi {{name}}!', { name: 'Alice' });  // "Hi Alice!"

// Built-in fallbacks
renderTemplate('Hi {{name}}!', {});  // "Hi there!" (name falls back to "there")

// Simple markdown support
markdownToHtml('**bold** and *italic*');
// "<strong>bold</strong> and <em>italic</em>"
```

### HTML Email Builder

```typescript
import { buildEmailHtml, buildButtonHtml, buildSimpleEmailHtml } from '@spawncamp/email';

// Dark theme email (matches SpawnCamp design)
const html = buildEmailHtml({
  body: 'Email content with **markdown**',
  closing: 'Thanks!\n— The Team',
  orgName: 'MyApp',
  accentColor: '#ffab91',       // default: peach
  logoUrl: 'https://...',       // optional
  unsubscribeLink: 'https://...',  // optional (omitted for transactional)
  isTransactional: false,       // true hides unsubscribe
  isPaid: false,                // true hides "Powered by" branding
});

// CTA button
const button = buildButtonHtml('Click Me', 'https://example.com');

// Simple white background email (for founder/transactional)
const simpleHtml = buildSimpleEmailHtml({
  body: '<p>Hello!</p>',
  signature: '<p>Best,<br>John</p>',
});
```

### Token Generation

```typescript
import {
  generateUnsubscribeToken,
  generateActionToken,
  generateVerificationCode,
  generateExpiringToken,
  validateExpiringToken,
} from '@spawncamp/email';

// Permanent unsubscribe token (64 hex chars)
const unsubToken = generateUnsubscribeToken();

// URL-safe action token (32 base64url chars)
const actionToken = generateActionToken();

// Short verification code (6 chars, e.g., "A1B2C3")
const code = generateVerificationCode();

// Time-limited token (expires in 24 hours)
const expiringToken = generateExpiringToken(24 * 60 * 60 * 1000);
const { isValid, isExpired, expiresAt } = validateExpiringToken(expiringToken);
```

### Webhook Handling

```typescript
import { createWebhookHandler } from '@spawncamp/email';

const handler = createWebhookHandler({
  customHeaderKey: 'X-MyApp-Email-Id',  // Track your own IDs
  onDelivered: async (emailId, customId) => {
    await db.updateEmailStatus(customId, 'delivered');
  },
  onOpened: async (emailId, customId) => {
    await db.recordEmailOpen(customId);
  },
  onBounced: async (emailId, bounceType, reason, customId) => {
    if (bounceType === 'hard') {
      await db.markEmailInvalid(customId);
    }
  },
  onComplained: async (emailId, customId) => {
    await db.unsubscribeUser(customId);
  },
});

// Express route
app.post('/webhook/resend', async (req, res) => {
  const result = await handler(req.body);
  res.json({ received: true, handled: result.handled });
});
```

## Design System Colors

The dark theme email builder uses these colors:

| Element | Color | Hex |
|---------|-------|-----|
| Outer background | Deep indigo | `#1a1a35` |
| Card background | Lighter indigo | `#252547` |
| Body text | Light gray | `#e5e5e5` |
| Muted text | Gray | `#9ca3af` |
| Border | Indigo border | `#3a3a5c` |
| Accent (CTA) | Peach | `#ffab91` |

## License

MIT
