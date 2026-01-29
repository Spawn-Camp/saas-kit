/**
 * Password hashing utilities for SpawnCamp authentication
 */

import bcrypt from 'bcryptjs';
import type { AuthConfig } from './types.js';

let saltRounds = 10;

/**
 * Configure password hashing settings
 */
export function configurePassword(options: Pick<AuthConfig, 'saltRounds'>): void {
  if (options.saltRounds) {
    saltRounds = options.saltRounds;
  }
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, saltRounds);
}

/**
 * Compare a plain text password with a hashed password
 */
export async function comparePassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

/**
 * Validate password strength
 * Returns array of validation errors, empty if valid
 */
export function validatePassword(password: string): string[] {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  // Optional: Add more rules
  // if (!/[A-Z]/.test(password)) {
  //   errors.push('Password must contain at least one uppercase letter');
  // }
  // if (!/[0-9]/.test(password)) {
  //   errors.push('Password must contain at least one number');
  // }

  return errors;
}
