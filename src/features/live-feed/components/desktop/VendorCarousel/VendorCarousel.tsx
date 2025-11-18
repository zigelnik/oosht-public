import React from 'react';
import { VendorLogo } from '../../../types';
import styles from './VendorCarousel.module.css';

interface VendorCarouselProps {
  vendorLogos: VendorLogo[];
  enabled: boolean;
}

const VendorCarousel: React.FC<VendorCarouselProps> = ({ vendorLogos, enabled }) => {
  if (!enabled || !vendorLogos || vendorLogos.length === 0) {
    return null;
  }

  // Build sequence: vendor logo + Oosht separator
  const logosWithSeparators: Array<{ type: 'logo' | 'separator'; data?: VendorLogo; id: string }> = [];
  vendorLogos.forEach((logo, index) => {
    logosWithSeparators.push({ type: 'logo', data: logo, id: logo.id });
    logosWithSeparators.push({ type: 'separator', id: `separator-${index}` });
  });

  const renderItem = (
    item: { type: 'logo' | 'separator'; data?: VendorLogo; id: string },
    index: number,
    prefix: string
  ) => {
    if (item.type === 'separator') {
      return (
        <div key={`${prefix}${item.id}-${index}`} className={styles.logoItem}>
          <img
            src="/assets/icons/logos/oosht_logo.svg"
            alt="Oosht"
            className={styles.ooshtLogo}
            loading="lazy"
          />
        </div>
      );
    }

    return (
      <div key={`${prefix}${item.id}-${index}`} className={styles.logoItem}>
        <img
          src={item.data?.logoUrl}
          alt={`${item.data?.vendorEmail} logo`}
          className={styles.logoImage}
          loading="lazy"
        />
      </div>
    );
  };

  return (
    <div className={styles.carouselContainer}>
      <div className={styles.carouselTrack}>
        {/* First “page” of logos */}
        <div className={styles.carouselGroup}>
          {logosWithSeparators.map((item, index) => renderItem(item, index, 'g1-'))}
        </div>

        {/* Second (duplicate) “page” of logos */}
        <div className={styles.carouselGroup} aria-hidden="true">
          {logosWithSeparators.map((item, index) => renderItem(item, index, 'g2-'))}
        </div>
      </div>
    </div>
  );
};

export default VendorCarousel;
