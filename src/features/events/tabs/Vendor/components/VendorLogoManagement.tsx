/**
 * Vendor Logo Management Component
 */

import React, { useRef } from 'react';
import styles from '../../../styles.module.css';
import { formatDate } from '../utils';

interface VendorLogo {
  id: string;
  logoUrl: string;
  vendorEmail: string;
  uploadedAt: any;
}

interface VendorLogoManagementProps {
  vendorLogos: VendorLogo[];
  carouselEnabled: boolean;
  uploadingLogo: boolean;
  logoFile: File | null;
  error: string | null;
  success: string | null;
  onLogoFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onLogoUpload: () => void;
  onDeleteLogo: (logoId: string) => void;
  onToggleCarousel: () => void;
}

export const VendorLogoManagement: React.FC<VendorLogoManagementProps> = ({
  vendorLogos,
  carouselEnabled,
  uploadingLogo,
  logoFile,
  error,
  success,
  onLogoFileSelect,
  onLogoUpload,
  onDeleteLogo,
  onToggleCarousel
}) => {
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.section}>
      <h3 className={styles.sectionTitle}>ניהול לוגואים של ספקים</h3>
      <p className={styles.sectionDescription}>
        העלה לוגואים של ספקים שיוצגו בקרוסלה בתחתית המסך במהלך האירוע.
      </p>

      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}

      {success && (
        <div className={styles.successMessage}>
          {success}
        </div>
      )}

      {/* Logo Upload */}
      <div className={styles.form}>
        <div className={styles.formGroup}>
          <label htmlFor="vendorLogo" className={styles.label}>
            העלה לוגו ספק
          </label>
          <div className={styles.inputGroup}>
            <input
              ref={logoFileInputRef}
              type="file"
              id="vendorLogo"
              accept="image/*"
              onChange={onLogoFileSelect}
              className={styles.input}
              disabled={uploadingLogo}
            />
            <button
              type="button"
              onClick={onLogoUpload}
              className={styles.primaryButton}
              disabled={uploadingLogo || !logoFile}
            >
              {uploadingLogo ? 'מעלה...' : 'העלה לוגו'}
            </button>
          </div>
        </div>
      </div>

      {/* Carousel Toggle */}
      <div className={styles.formGroup} style={{ marginTop: '20px' }}>
        <label className={styles.label} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={carouselEnabled}
            onChange={onToggleCarousel}
            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
          />
          <span>הצג קרוסלת לוגואים במסך האירוע</span>
        </label>
        <p className={styles.sectionDescription} style={{ marginTop: '8px', fontSize: '14px', color: '#666' }}>
          {carouselEnabled
            ? 'הקרוסלה מופעלת ותוצג בתחתית המסך במהלך האירוע'
            : 'הקרוסלה מושבתת ולא תוצג במהלך האירוע'}
        </p>
      </div>

      {/* Logos List */}
      {vendorLogos.length > 0 && (
        <div style={{ marginTop: '30px' }}>
          <h4 className={styles.sectionTitle} style={{ fontSize: '18px', marginBottom: '15px' }}>
            לוגואים שהועלו ({vendorLogos.length})
          </h4>
          <div className={styles.list}>
            {vendorLogos.map((logo) => (
              <div key={logo.id} className={styles.listItem}>
                <div className={styles.listItemContent}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img
                      src={logo.logoUrl}
                      alt={`${logo.vendorEmail} logo`}
                      style={{
                        maxHeight: '40px',
                        maxWidth: '100px',
                        objectFit: 'contain',
                        backgroundColor: '#f5f5f5',
                        padding: '5px',
                        borderRadius: '4px'
                      }}
                    />
                    <div>
                      <div className={styles.listItemTitle}>{logo.vendorEmail}</div>
                      <div className={styles.listItemMeta}>
                        הועלה: {formatDate(logo.uploadedAt)}
                      </div>
                    </div>
                  </div>
                </div>
                <div className={styles.actionButtons}>
                  <button
                    onClick={() => onDeleteLogo(logo.id)}
                    className={styles.deleteButton}
                    title="מחק לוגו"
                  >
                    🗑️ מחק
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

