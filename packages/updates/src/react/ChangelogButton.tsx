/**
 * Changelog Button Component
 *
 * Displays a button with unread badge to trigger changelog modal.
 */

import React from 'react';

export interface ChangelogButtonProps {
  /** Number of unread entries */
  unreadCount: number;
  /** Called when button is clicked */
  onClick: () => void;
  /** Optional custom icon (default: bell/megaphone) */
  icon?: React.ReactNode;
  /** Optional aria label */
  ariaLabel?: string;
  /** Optional class name for styling */
  className?: string;
  /** Optional button variant */
  variant?: 'icon' | 'text' | 'icon-text';
  /** Optional button text (for text/icon-text variants) */
  text?: string;
}

/**
 * Default bell/megaphone icon
 */
function DefaultIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export function ChangelogButton({
  unreadCount,
  onClick,
  icon,
  ariaLabel = 'View updates',
  className = '',
  variant = 'icon',
  text = "What's New",
}: ChangelogButtonProps) {
  const showBadge = unreadCount > 0;

  const baseStyles = {
    position: 'relative' as const,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: variant === 'icon' ? '0.5rem' : '0.5rem 1rem',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    borderRadius: '0.375rem',
    color: 'inherit',
    fontSize: '0.875rem',
    fontWeight: 500,
    transition: 'background-color 0.15s',
  };

  const badgeStyles = {
    position: 'absolute' as const,
    top: variant === 'icon' ? '-4px' : '50%',
    right: variant === 'icon' ? '-4px' : '-8px',
    transform: variant === 'icon' ? 'none' : 'translateY(-50%)',
    minWidth: '18px',
    height: '18px',
    padding: '0 5px',
    borderRadius: '9px',
    backgroundColor: '#ef4444',
    color: '#fff',
    fontSize: '11px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1,
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={className}
      style={className ? undefined : baseStyles}
    >
      {(variant === 'icon' || variant === 'icon-text') && (icon || <DefaultIcon />)}
      {(variant === 'text' || variant === 'icon-text') && <span>{text}</span>}
      {showBadge && (
        <span style={badgeStyles} aria-label={`${unreadCount} unread updates`}>
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}
