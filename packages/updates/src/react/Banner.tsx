/**
 * Banner Component
 *
 * Displays a dismissible announcement banner.
 */

import React from 'react';
import type { Banner as BannerType, BannerType as BannerVariant } from '../types.js';
import { BANNER_TYPE_COLORS, BANNER_TYPE_COLORS_DARK } from '../types.js';

export interface BannerProps {
  /** The banner to display */
  banner: BannerType;
  /** Called when banner is dismissed */
  onDismiss?: (bannerId: string) => void;
  /** Whether to use dark mode colors */
  darkMode?: boolean;
  /** Optional class name for styling */
  className?: string;
  /** Optional custom icon renderer */
  renderIcon?: (type: BannerVariant) => React.ReactNode;
}

/**
 * Default icons for each banner type
 */
function DefaultIcon({ type }: { type: BannerVariant }) {
  const iconProps = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (type) {
    case 'error':
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      );
    case 'warning':
      return (
        <svg {...iconProps}>
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'success':
      return (
        <svg {...iconProps}>
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      );
    case 'info':
    default:
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      );
  }
}

export function Banner({
  banner,
  onDismiss,
  darkMode = false,
  className = '',
  renderIcon,
}: BannerProps) {
  const colors = darkMode
    ? BANNER_TYPE_COLORS_DARK[banner.type]
    : BANNER_TYPE_COLORS[banner.type];

  const containerStyles: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    backgroundColor: colors.bg,
    borderLeft: `4px solid ${colors.border}`,
    borderRadius: '0.375rem',
    color: colors.text,
  };

  const messageStyles: React.CSSProperties = {
    flex: 1,
    fontSize: '0.875rem',
    lineHeight: 1.5,
  };

  const linkStyles: React.CSSProperties = {
    color: 'inherit',
    fontWeight: 500,
    textDecoration: 'underline',
    marginLeft: '0.5rem',
  };

  const dismissStyles: React.CSSProperties = {
    background: 'none',
    border: 'none',
    padding: '0.25rem',
    cursor: 'pointer',
    color: 'inherit',
    opacity: 0.7,
    borderRadius: '0.25rem',
  };

  return (
    <div
      role="alert"
      style={containerStyles}
      className={className}
    >
      {/* Icon */}
      <div style={{ flexShrink: 0 }}>
        {renderIcon ? renderIcon(banner.type) : <DefaultIcon type={banner.type} />}
      </div>

      {/* Message */}
      <div style={messageStyles}>
        {banner.message}
        {banner.linkUrl && (
          <a
            href={banner.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={linkStyles}
          >
            {banner.linkText || 'Learn more'}
          </a>
        )}
      </div>

      {/* Dismiss button */}
      {banner.dismissible && onDismiss && (
        <button
          type="button"
          onClick={() => onDismiss(banner.id)}
          style={dismissStyles}
          aria-label="Dismiss"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}

/**
 * Renders multiple banners in a stack
 */
export interface BannerStackProps {
  /** Banners to display */
  banners: BannerType[];
  /** Called when a banner is dismissed */
  onDismiss?: (bannerId: string) => void;
  /** Whether to use dark mode colors */
  darkMode?: boolean;
  /** Gap between banners */
  gap?: string;
  /** Optional class name */
  className?: string;
}

export function BannerStack({
  banners,
  onDismiss,
  darkMode = false,
  gap = '0.5rem',
  className = '',
}: BannerStackProps) {
  if (banners.length === 0) return null;

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap }}
      className={className}
    >
      {banners.map((banner) => (
        <Banner
          key={banner.id}
          banner={banner}
          onDismiss={onDismiss}
          darkMode={darkMode}
        />
      ))}
    </div>
  );
}
