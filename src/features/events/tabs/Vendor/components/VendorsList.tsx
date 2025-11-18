/**
 * Vendors List Component
 */

import React from 'react';
import styles from '../../../styles.module.css';
import { formatDate } from '../utils';

interface VendorItem {
  id: string;
  email: string;
  type: 'invite' | 'vendor';
  status: 'pending' | 'accepted' | 'expired' | 'active' | 'disabled';
  createdAt: any;
  expiresAt?: any;
  userId?: string;
  disabled?: boolean;
}

interface VendorsListProps {
  vendors: VendorItem[];
  loadingData: boolean;
  onCancelInvite: (inviteId: string, email: string) => void;
  onToggleVendorStatus: (userId: string, currentStatus: boolean) => void;
  onRemoveVendor: (userId: string) => void;
}

export const VendorsList: React.FC<VendorsListProps> = ({
  vendors,
  loadingData,
  onCancelInvite,
  onToggleVendorStatus,
  onRemoveVendor
}) => {
  return (
    <div className={styles.section}>
      <h3 className={styles.sectionTitle}>
        רשימת ספקים ({vendors.length})
      </h3>

      {loadingData ? (
        <p className={styles.loadingText}>טוען...</p>
      ) : vendors.length === 0 ? (
        <p className={styles.emptyText}>אין ספקים או הזמנות</p>
      ) : (
        <div className={styles.list}>
          {vendors.map(vendor => {
            const isInvite = vendor.type === 'invite';
            const isPending = vendor.status === 'pending';
            const isAccepted = vendor.status === 'accepted';
            const isExpired = vendor.status === 'expired';
            const isDisabled = vendor.status === 'disabled';
            const isActive = vendor.status === 'active';

            return (
              <div key={vendor.id} className={styles.listItem}>
                <div className={styles.listItemContent}>
                  <div className={styles.listItemTitle}>
                    {isInvite ? null : <span className={styles.vendorBadge}>ספק</span>}
                    {vendor.email}
                    {isDisabled && (
                      <span className={styles.disabledBadge}> (מושבת)</span>
                    )}
                  </div>
                  <div className={styles.listItemMeta}>
                    {isInvite ? (
                      <>
                        <span>נשלח: {formatDate(vendor.createdAt)}</span>
                        <span className={styles.separator}>•</span>
                        <span>פג תוקף: {formatDate(vendor.expiresAt)}</span>
                        <span className={styles.separator}>•</span>
                        <span className={`${styles.status} ${styles[vendor.status]}`}>
                          {isPending && '⏳ ממתין'}
                          {isAccepted && '✓ התקבל'}
                          {isExpired && '⚠ פג תוקף'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>נוסף: {formatDate(vendor.createdAt)}</span>
                        <span className={styles.separator}>•</span>
                        <span className={`${styles.status} ${styles[vendor.status]}`}>
                          {isActive && '✓ פעיל'}
                          {isDisabled && '⚠ מושבת'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className={styles.actionButtons}>
                  {isInvite && isPending && (
                    <button
                      onClick={() => onCancelInvite(vendor.id, vendor.email)}
                      className={styles.cancelButton}
                      title="בטל הזמנה"
                    >
                      ✕ בטל
                    </button>
                  )}
                  {!isInvite && (
                    <>
                      <button
                        onClick={() => onToggleVendorStatus(vendor.userId!, vendor.disabled || false)}
                        className={isDisabled ? styles.enableButton : styles.disableButton}
                        title={isDisabled ? 'הפעל ספק' : 'השבת ספק'}
                      >
                        {isDisabled ? '✓ הפעל' : '⚠ השבת'}
                      </button>
                      <button
                        onClick={() => onRemoveVendor(vendor.userId!)}
                        className={styles.deleteButton}
                        title="הסר ספק"
                      >
                        🗑️ הסר
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

