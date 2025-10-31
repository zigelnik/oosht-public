/**
 * Vendor Tab Component
 * 
 * This component allows event owners to invite vendors by email.
 * Vendors receive a magic link to accept the invite and join the event.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import styles from '../styles.module.css';

interface VendorInvite {
  id: string;
  eventId: string;
  email: string;
  role: string;
  token: string;
  expiresAt: any;
  acceptedAt?: any;
  createdAt: any;
  createdBy: string;
}

interface EventMembership {
  eventId: string;
  userId: string;
  role: string;
  createdAt: any;
  addedBy?: string;
}

interface VendorTabProps {
  eventId: string;
}

const VendorTab: React.FC<VendorTabProps> = ({ eventId }) => {
  const { user } = useAuth();
  const [vendorEmail, setVendorEmail] = useState('');
  const [invites, setInvites] = useState<VendorInvite[]>([]);
  const [vendors, setVendors] = useState<EventMembership[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Load invites and vendors
  useEffect(() => {
    loadData();
  }, [eventId]);

  const loadData = async () => {
    setLoadingData(true);
    setError(null);
    try {
      // Use API endpoint instead of direct Firestore access
      const response = await fetch(`/api/vendor/list?eventId=${eventId}`);
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to load vendor data');
      }
      
      const data = await response.json();
      setInvites(data.invites || []);
      setVendors(data.vendors || []);
    } catch (err: any) {
      console.error('Error loading vendor data:', err);
      setError(err.message || 'Failed to load vendor information');
    } finally {
      setLoadingData(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!vendorEmail.trim() || !emailRegex.test(vendorEmail.trim())) {
      setError('Please enter a valid email address');
      return;
    }

    if (!user) {
      setError('You must be logged in to send invites');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/vendor/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId,
          email: vendorEmail.trim(),
          userId: user.uid
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send invite');
      }

      setSuccess(`Invite sent successfully to ${vendorEmail}!`);
      setVendorEmail('');
      await loadData(); // Refresh list
      
      // Clear success message after 5 seconds
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      console.error('Error sending invite:', err);
      setError(err.message || 'Failed to send invite');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    try {
      // Handle Firestore Timestamp from client SDK
      if (timestamp.toDate && typeof timestamp.toDate === 'function') {
        return timestamp.toDate().toLocaleDateString('he-IL');
      }
      // Handle Firestore Timestamp from Admin SDK (has _seconds)
      if (timestamp._seconds !== undefined) {
        return new Date(timestamp._seconds * 1000).toLocaleDateString('he-IL');
      }
      // Handle plain objects with seconds
      if (timestamp.seconds !== undefined) {
        return new Date(timestamp.seconds * 1000).toLocaleDateString('he-IL');
      }
      // Handle ISO string or number
      const date = new Date(timestamp);
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString('he-IL');
      }
      return 'N/A';
    } catch (error) {
      console.error('Error formatting date:', error, timestamp);
      return 'N/A';
    }
  };

  const isInviteExpired = (invite: VendorInvite) => {
    if (!invite.expiresAt) return false;
    try {
      const now = new Date();
      let expiresAt: Date;
      
      if (invite.expiresAt.toDate && typeof invite.expiresAt.toDate === 'function') {
        expiresAt = invite.expiresAt.toDate();
      } else if (invite.expiresAt._seconds !== undefined) {
        expiresAt = new Date(invite.expiresAt._seconds * 1000);
      } else if (invite.expiresAt.seconds !== undefined) {
        expiresAt = new Date(invite.expiresAt.seconds * 1000);
      } else {
        expiresAt = new Date(invite.expiresAt);
      }
      
      return now > expiresAt;
    } catch (error) {
      console.error('Error checking expiration:', error);
      return false;
    }
  };

  const getInviteStatus = (invite: VendorInvite) => {
    if (invite.acceptedAt) return 'accepted';
    if (isInviteExpired(invite)) return 'expired';
    return 'pending';
  };

  const handleRemoveVendor = async (userId: string) => {
    if (!confirm('האם אתה בטוח שברצונך להסיר ספק זה? הספק לא יוכל יותר להעלות תכנים לאירוע.')) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/vendor/remove', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId,
          userId
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove vendor');
      }

      setSuccess('הספק הוסר בהצלחה!');
      await loadData(); // Refresh list
      
      // Clear success message after 5 seconds
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      console.error('Error removing vendor:', err);
      setError(err.message || 'Failed to remove vendor');
    }
  };

  return (
    <div className={styles.tabContent}>
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>הזמן ספק</h3>
        <p className={styles.sectionDescription}>
          שלח הזמנה לספק בדוא"ל. הספק יקבל קישור להצטרפות לאירוע.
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

        <form onSubmit={handleSendInvite} className={styles.form}>
          <div className={styles.formGroup}>
            <label htmlFor="vendorEmail" className={styles.label}>
              כתובת דוא"ל של הספק
            </label>
            <div className={styles.inputGroup}>
              <input
                type="email"
                id="vendorEmail"
                value={vendorEmail}
                onChange={(e) => setVendorEmail(e.target.value)}
                placeholder="vendor@example.com"
                className={styles.input}
                disabled={loading}
                dir="ltr"
              />
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={loading || !vendorEmail.trim()}
              >
                {loading ? 'שולח...' : 'שלח הזמנה'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Pending Invites */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>הזמנות ממתינות ({invites.length})</h3>
        
        {loadingData ? (
          <p className={styles.loadingText}>טוען...</p>
        ) : invites.length === 0 ? (
          <p className={styles.emptyText}>אין הזמנות ממתינות</p>
        ) : (
          <div className={styles.list}>
            {invites.map(invite => {
              const status = getInviteStatus(invite);
              return (
                <div key={invite.id || invite.token} className={styles.listItem}>
                  <div className={styles.listItemContent}>
                    <div className={styles.listItemTitle}>{invite.email}</div>
                    <div className={styles.listItemMeta}>
                      <span>נשלח: {formatDate(invite.createdAt)}</span>
                      <span className={styles.separator}>•</span>
                      <span>פג תוקף: {formatDate(invite.expiresAt)}</span>
                      <span className={styles.separator}>•</span>
                      <span className={`${styles.status} ${styles[status]}`}>
                        {status === 'accepted' && '✓ התקבל'}
                        {status === 'expired' && '⚠ פג תוקף'}
                        {status === 'pending' && '⏳ ממתין'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Vendors */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>ספקים פעילים ({vendors.length})</h3>
        
        {loadingData ? (
          <p className={styles.loadingText}>טוען...</p>
        ) : vendors.length === 0 ? (
          <p className={styles.emptyText}>אין ספקים פעילים</p>
        ) : (
          <div className={styles.list}>
            {vendors.map(vendor => (
              <div key={`${vendor.eventId}_${vendor.userId}`} className={styles.listItem}>
                <div className={styles.listItemContent}>
                  <div className={styles.listItemTitle}>
                    <span className={styles.vendorBadge}>ספק</span>
                    מזהה: {vendor.userId.substring(0, 8)}...
                  </div>
                  <div className={styles.listItemMeta}>
                    נוסף: {formatDate(vendor.createdAt)}
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveVendor(vendor.userId)}
                  className={styles.deleteButton}
                  title="הסר ספק"
                >
                  🗑️ הסר
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className={styles.infoBox}>
        <h4 className={styles.infoTitle}>איך זה עובד?</h4>
        <ol className={styles.infoList}>
          <li>הזן את כתובת הדוא"ל של הספק ולחץ "שלח הזמנה"</li>
          <li>הספק יקבל דוא"ל עם קישור מאובטח</li>
          <li>הספק לוחץ על הקישור ונכנס/נרשם למערכת</li>
          <li>לאחר האישור, הספק יצטרף לאירוע שלך</li>
          <li>הספק יכול להעלות תמונות ותכנים לאירוע</li>
        </ol>
        <p className={styles.infoNote}>
          <strong>שים לב:</strong> ההזמנה תפוג אחרי 7 ימים.
        </p>
      </div>
    </div>
  );
};

export default VendorTab;

