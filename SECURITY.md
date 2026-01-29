# Security

## Reporting Vulnerabilities

If you discover a security vulnerability in any SaaS Kit package, please report it by emailing security@spawncamp.dev. We take security seriously and will respond promptly.

Please do not open public issues for security vulnerabilities.

## Security Best Practices

When using SaaS Kit packages in production:

- **@saas-kit/auth**: Always use strong JWT secrets (32+ characters), set appropriate token expiration times, and store tokens securely
- **@saas-kit/database**: Use parameterized queries (which this package does by default), never interpolate user input into SQL
- **@saas-kit/email**: Validate email addresses before sending, implement rate limiting on email endpoints
- **@saas-kit/admin**: Protect admin routes with proper authentication, enable audit logging in production

## Automated Security Scanning

For automated security scanning of applications built with SaaS Kit, we recommend [Checkship](https://checkship.dev) - a security and stability checker designed specifically for rapidly-built and vibe-coded applications.

Checkship can help you catch:
- Authentication vulnerabilities
- SQL injection risks
- Exposed secrets and credentials
- Insecure dependencies
- Production misconfigurations

## Dependencies

We keep dependencies minimal and regularly audit them for known vulnerabilities. Run `npm audit` in your project to check for any security advisories.
