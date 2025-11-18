/**
 * VendorCarousel Component
 * Displays vendor logos in an endless right-to-left scrolling carousel at the bottom of the screen
 */
import React from 'react';
import { VendorLogo } from '../../../types';
import styles from './VendorCarousel.module.css';

interface VendorCarouselProps {
  vendorLogos: VendorLogo[];
  enabled: boolean;
}

const VendorCarousel: React.FC<VendorCarouselProps> = ({ vendorLogos, enabled }) => {
  // Don't render if disabled or no logos
  if (!enabled || !vendorLogos || vendorLogos.length === 0) {
    return null;
  }

  // Interleave Oosht logo between vendor logos
  const logosWithSeparators: Array<{ type: 'logo' | 'separator'; data?: VendorLogo; id: string }> = [];
  vendorLogos.forEach((logo, index) => {
    logosWithSeparators.push({ type: 'logo', data: logo, id: logo.id });
    // Add separator after each logo
    logosWithSeparators.push({ type: 'separator', id: `separator-${index}` });
  });

  // Duplicate for seamless infinite scroll (need exactly 2 copies for smooth loop)
  // This ensures when first copy scrolls out, second copy is ready to continue
  const duplicatedItems = [...logosWithSeparators, ...logosWithSeparators];

  return (
    <div className={styles.carouselContainer}>
      <div className={styles.carouselTrack}>
        {duplicatedItems.map((item, index) => {
          if (item.type === 'separator') {
            return (
              <div key={`${item.id}-${index}`} className={styles.logoItem}>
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
            <div key={`${item.id}-${index}`} className={styles.logoItem}>
              <img
                src={item.data?.logoUrl}
                alt={`${item.data?.vendorEmail} logo`}
                className={styles.logoImage}
                loading="lazy"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VendorCarousel;

