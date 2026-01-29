/**
 * React components and hooks for @spawncamp/updates
 *
 * @example Basic changelog setup
 * ```tsx
 * import { useChangelog, ChangelogButton, ChangelogModal } from '@spawncamp/updates/react';
 *
 * function App() {
 *   const changelog = useChangelog({
 *     entries,
 *     onMarkViewed: (timestamp) => saveToServer(timestamp),
 *   });
 *
 *   return (
 *     <>
 *       <ChangelogButton
 *         unreadCount={changelog.unreadCount}
 *         onClick={changelog.open}
 *       />
 *       <ChangelogModal
 *         isOpen={changelog.isOpen}
 *         onClose={changelog.close}
 *         entries={changelog.publishedEntries}
 *       />
 *     </>
 *   );
 * }
 * ```
 *
 * @example Banners with targeting
 * ```tsx
 * import { useBanners, BannerStack } from '@spawncamp/updates/react';
 *
 * function App() {
 *   const banners = useBanners({
 *     banners: allBanners,
 *     context: { plan: user.plan, organizationId: user.orgId },
 *     onDismiss: (id) => trackDismissal(id),
 *   });
 *
 *   return (
 *     <BannerStack
 *       banners={banners.visibleBanners}
 *       onDismiss={banners.dismiss}
 *     />
 *   );
 * }
 * ```
 */

// Components
export { ChangelogButton, type ChangelogButtonProps } from './ChangelogButton.js';
export { ChangelogModal, type ChangelogModalProps } from './ChangelogModal.js';
export { Banner, BannerStack, type BannerProps, type BannerStackProps } from './Banner.js';

// Hooks
export { useChangelog, type UseChangelogOptions, type UseChangelogResult } from './useChangelog.js';
export { useBanners, type UseBannersOptions, type UseBannersResult } from './useBanners.js';
