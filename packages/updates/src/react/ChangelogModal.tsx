/**
 * Changelog Modal Component
 *
 * Displays changelog entries in a modal dialog.
 */

import React, { useEffect, useCallback } from 'react';
import type { ChangelogEntry, ChangelogTag } from '../types.js';

export interface ChangelogModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Called when modal should close */
  onClose: () => void;
  /** Changelog entries to display */
  entries: ChangelogEntry[];
  /** Optional title */
  title?: string;
  /** Optional callback when an entry is viewed */
  onEntryViewed?: (entry: ChangelogEntry) => void;
  /** Optional custom tag renderer */
  renderTag?: (tag: ChangelogTag) => React.ReactNode;
  /** Optional custom content renderer (for markdown) */
  renderContent?: (content: string) => React.ReactNode;
  /** Optional class name for styling */
  className?: string;
  /** Optional max height for content area */
  maxHeight?: string;
}

/**
 * Default tag renderer
 */
function DefaultTag({ tag }: { tag: ChangelogTag }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: 500,
        backgroundColor: tag.color + '20',
        color: tag.color,
        marginRight: '6px',
      }}
    >
      {tag.name}
    </span>
  );
}

/**
 * Default content renderer (plain text)
 */
function DefaultContent({ content }: { content: string }) {
  return (
    <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
      {content}
    </div>
  );
}

/**
 * Single changelog entry card
 */
function EntryCard({
  entry,
  renderTag,
  renderContent,
}: {
  entry: ChangelogEntry;
  renderTag?: (tag: ChangelogTag) => React.ReactNode;
  renderContent?: (content: string) => React.ReactNode;
}) {
  const formattedDate = entry.publishedAt
    ? new Date(entry.publishedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Draft';

  return (
    <article
      style={{
        padding: '1.5rem',
        borderBottom: '1px solid var(--border-color, #e5e7eb)',
      }}
    >
      {/* Header */}
      <header style={{ marginBottom: '0.75rem' }}>
        {/* Tags */}
        {entry.tags.length > 0 && (
          <div style={{ marginBottom: '0.5rem' }}>
            {entry.tags.map((tag) =>
              renderTag ? (
                <React.Fragment key={tag.id}>{renderTag(tag)}</React.Fragment>
              ) : (
                <DefaultTag key={tag.id} tag={tag} />
              )
            )}
          </div>
        )}

        {/* Title */}
        <h3
          style={{
            margin: 0,
            fontSize: '1.125rem',
            fontWeight: 600,
            color: 'var(--text-primary, #111827)',
          }}
        >
          {entry.title}
        </h3>

        {/* Date */}
        <time
          dateTime={entry.publishedAt || undefined}
          style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary, #6b7280)',
          }}
        >
          {formattedDate}
        </time>
      </header>

      {/* Image */}
      {entry.imageUrl && (
        <img
          src={entry.imageUrl}
          alt=""
          style={{
            width: '100%',
            borderRadius: '0.5rem',
            marginBottom: '1rem',
          }}
        />
      )}

      {/* Content */}
      <div style={{ color: 'var(--text-primary, #374151)' }}>
        {renderContent ? renderContent(entry.content) : <DefaultContent content={entry.content} />}
      </div>

      {/* Learn more link */}
      {entry.learnMoreUrl && (
        <a
          href={entry.learnMoreUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-block',
            marginTop: '1rem',
            color: 'var(--link-color, #3b82f6)',
            fontSize: '0.875rem',
            fontWeight: 500,
            textDecoration: 'none',
          }}
        >
          Learn more &rarr;
        </a>
      )}
    </article>
  );
}

export function ChangelogModal({
  isOpen,
  onClose,
  entries,
  title = "What's New",
  onEntryViewed,
  renderTag,
  renderContent,
  className = '',
  maxHeight = '70vh',
}: ChangelogModalProps) {
  // Handle escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      // Notify first entry viewed
      if (entries.length > 0 && onEntryViewed) {
        onEntryViewed(entries[0]);
      }
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleKeyDown, entries, onEntryViewed]);

  if (!isOpen) return null;

  const overlayStyles: React.CSSProperties = {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    zIndex: 50,
  };

  const modalStyles: React.CSSProperties = {
    backgroundColor: 'var(--modal-bg, #ffffff)',
    borderRadius: '0.75rem',
    width: '100%',
    maxWidth: '600px',
    maxHeight: maxHeight,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  };

  const headerStyles: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.5rem',
    borderBottom: '1px solid var(--border-color, #e5e7eb)',
  };

  const closeButtonStyles: React.CSSProperties = {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0.5rem',
    color: 'var(--text-secondary, #6b7280)',
    borderRadius: '0.375rem',
  };

  return (
    <div
      style={overlayStyles}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="changelog-title"
    >
      <div style={modalStyles} className={className}>
        {/* Header */}
        <header style={headerStyles}>
          <h2
            id="changelog-title"
            style={{
              margin: 0,
              fontSize: '1.25rem',
              fontWeight: 600,
              color: 'var(--text-primary, #111827)',
            }}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={closeButtonStyles}
            aria-label="Close"
          >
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        {/* Content */}
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {entries.length === 0 ? (
            <div
              style={{
                padding: '3rem',
                textAlign: 'center',
                color: 'var(--text-secondary, #6b7280)',
              }}
            >
              No updates yet. Check back soon!
            </div>
          ) : (
            entries.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                renderTag={renderTag}
                renderContent={renderContent}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
