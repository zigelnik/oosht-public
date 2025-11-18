/**
 * Manager View Component
 * Renders the desktop view for event managers with QR code and image carousel
 */

import React from 'react';
import { ImageCarousel, QRCode, VendorCarousel } from '@/features/live-feed/components/desktop';
import { EventData, Post, formatPostTime } from '@/features/live-feed';

interface ManagerViewProps {
  event: EventData | null;
  posts: Post[];
  eventStyles: Record<string, React.CSSProperties>;
  themeStyles: Partial<Record<string, React.CSSProperties>>;
  eventId: string | string[] | undefined;
  isAuthenticated: boolean;
  styles: {
    qrCodeContainer: string;
    hidden: string;
    sizeControls: string;
    sizeButton: string;
    qrToggleButton: string;
    expanded: string;
    fullscreenButton: string;
    managerView: string;
  };
}

export const ManagerView: React.FC<ManagerViewProps> = ({
  event,
  posts,
  eventStyles,
  themeStyles,
  eventId,
  isAuthenticated,
  styles,
}) => {
  const imagePosts = posts.filter((post) => post.type === 'image' && post.imageUrl);

  return (
    <>
      {/* QR Code Display */}
      <QRCode
        eventId={eventId as string}
        isAuthenticated={isAuthenticated}
        styles={{
          qrCodeContainer: styles.qrCodeContainer,
          hidden: styles.hidden,
          sizeControls: styles.sizeControls,
          sizeButton: styles.sizeButton,
          qrToggleButton: styles.qrToggleButton,
          expanded: styles.expanded,
          fullscreenButton: styles.fullscreenButton,
        }}
      />
      <div className={styles.managerView}>
        <ImageCarousel
          imagePosts={imagePosts}
          formatPostTime={formatPostTime}
          eventStyles={eventStyles}
          themeStyles={themeStyles}
          imageTransitionSpeed={event?.imageTransitionSpeed ?? 3000}
          showCaptionOverlay
          showLikeCount
          isFullWidth
        />
      </div>
      <VendorCarousel
        vendorLogos={event?.vendorLogos || []}
        enabled={event?.vendorCarouselEnabled || false}
      />
    </>
  );
};

