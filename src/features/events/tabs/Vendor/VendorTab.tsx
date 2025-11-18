/**
 * Vendor Tab Component
 * 
 * This component allows event owners to invite vendors by email.
 * Vendors receive a magic link to accept the invite and join the event.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import styles from '../../styles.module.css';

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
  userEmail?: string;
  id?: string;
  disabled?: boolean;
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
  
  // Vendor logo states
  const [vendorLogos, setVendorLogos] = useState<any[]>([]);
  const [carouselEnabled, setCarouselEnabled] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  // Load invites and vendors
  useEffect(() => {
    loadData();
    loadVendorLogos();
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
      // console.error('Error loading vendor data:', err);
      setError(err.message || 'Failed to load vendor information');
    } finally {
      setLoadingData(false);
    }
  };

  const loadVendorLogos = async () => {
    try {
      const response = await fetch(`/api/vendor-logos/list?eventId=${eventId}`);
      if (!response.ok) {
        throw new Error('Failed to load vendor logos');
      }
      const data = await response.json();
      setVendorLogos(data.logos || []);
      setCarouselEnabled(data.carouselEnabled || false);
    } catch (err: any) {
      console.error('Error loading vendor logos:', err);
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
      // console.error('Error sending invite:', err);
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
      // console.error('Error formatting date:', error, timestamp);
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
      // console.error('Error checking expiration:', error);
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
      // console.error('Error removing vendor:', err);
      setError(err.message || 'Failed to remove vendor');
    }
  };

  const handleCancelInvite = async (inviteId: string, email: string) => {
    if (!confirm(`האם אתה בטוח שברצונך לבטל את ההזמנה ל-${email}?`)) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/vendor/cancel-invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inviteId
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel invite');
      }

      setSuccess('ההזמנה בוטלה בהצלחה!');
      await loadData(); // Refresh list
      
      // Clear success message after 5 seconds
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      // console.error('Error canceling invite:', err);
      setError(err.message || 'Failed to cancel invite');
    }
  };

  const handleLogoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setLogoFile(files[0]);
      setError(null);
    }
  };

  const handleLogoUpload = async () => {
    if (!logoFile || !user) {
      setError('אנא בחר קובץ לוגו');
      return;
    }

    setUploadingLogo(true);
    setError(null);
    setSuccess(null);

    try {
      // Step 1: Get presigned upload URL from R2
      const urlResponse = await fetch('/api/r2/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: eventId,
          contentType: logoFile.type,
          uploadType: 'vendor-logo'
        }),
      });

      if (!urlResponse.ok) {
        throw new Error('Failed to get upload URL');
      }

      const { uploadUrl, publicUrl } = await urlResponse.json();

      // Step 2: Upload file directly to R2
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: logoFile,
        headers: {
          'Content-Type': logoFile.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload logo to R2');
      }

      // Step 3: Save logo metadata to Firestore
      const saveResponse = await fetch('/api/vendor-logos/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          vendorId: user.uid,
          vendorEmail: user.email || '',
          logoUrl: publicUrl,
        }),
      });

      if (!saveResponse.ok) {
        const data = await saveResponse.json();
        throw new Error(data.error || 'Failed to save logo');
      }

      setSuccess('הלוגו הועלה בהצלחה!');
      setLogoFile(null);
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = '';
      }
      await loadVendorLogos();
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleDeleteLogo = async (logoId: string) => {
    if (!confirm('האם אתה בטוח שברצונך למחוק את הלוגו הזה?')) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/vendor-logos/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          logoId,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete logo');
      }

      setSuccess('הלוגו נמחק בהצלחה!');
      await loadVendorLogos();
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete logo');
    }
  };

  const handleToggleCarousel = async () => {
    const newEnabled = !carouselEnabled;
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/vendor-logos/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          enabled: newEnabled,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to toggle carousel');
      }

      setCarouselEnabled(newEnabled);
      setSuccess(newEnabled ? 'הקרוסלה הופעלה!' : 'הקרוסלה הושבתה!');
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Failed to toggle carousel');
    }
  };

  const handleToggleVendorStatus = async (userId: string, currentStatus: boolean) => {
    const action = currentStatus ? 'הפעיל' : 'להשבית';
    if (!confirm(`האם אתה בטוח שברצונך ${action} את הספק הזה?`)) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/vendor/toggle-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId,
          userId,
          disabled: !currentStatus
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update vendor status');
      }

      setSuccess(currentStatus ? 'הספק הופעל בהצלחה!' : 'הספק הושבת בהצלחה!');
      await loadData(); // Refresh list
      
      // Clear success message after 5 seconds
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      // console.error('Error toggling vendor status:', err);
      setError(err.message || 'Failed to update vendor status');
    }
  };

  // Combine invites and vendors into a unified list
  const getAllVendors = () => {
    const allVendors: Array<{
      id: string;
      email: string;
      type: 'invite' | 'vendor';
      status: 'pending' | 'accepted' | 'expired' | 'active' | 'disabled';
      createdAt: any;
      expiresAt?: any;
      userId?: string;
      disabled?: boolean;
    }> = [];

    // Create a map of vendor emails (both active and disabled) to avoid duplicates
    const vendorEmails = new Set<string>();
    vendors.forEach(vendor => {
      if (vendor.userEmail) {
        vendorEmails.add(vendor.userEmail.toLowerCase());
      }
    });

    // Add invites, but:
    // 1. Skip accepted invites that have a corresponding vendor membership (show membership instead)
    // 2. Skip accepted invites that don't have a membership (vendor was removed)
    // This ensures removed vendors don't show up in the list
    invites.forEach(invite => {
      const inviteStatus = getInviteStatus(invite);
      
      // If invite is accepted, only show it if there's a corresponding vendor membership
      // If there's no membership, it means the vendor was removed, so don't show the invite
      if (inviteStatus === 'accepted') {
        // Only show accepted invites that have a corresponding vendor membership
        // (though in practice, we'll show the membership entry instead via the filter above)
        if (!vendorEmails.has(invite.email.toLowerCase())) {
          return; // Skip - vendor was removed or doesn't exist
        }
        // If there IS a membership, skip the invite and show the membership instead
        return; // Skip accepted invites - we'll show the membership entry
      }
      
      // Show pending and expired invites
      allVendors.push({
        id: invite.id || invite.token,
        email: invite.email,
        type: 'invite',
        status: inviteStatus === 'expired' ? 'expired' : 'pending',
        createdAt: invite.createdAt,
        expiresAt: invite.expiresAt
      });
    });

    // Add active vendors
    vendors.forEach(vendor => {
      const status = vendor.disabled ? 'disabled' : 'active';
      allVendors.push({
        id: vendor.id || `${vendor.eventId}_${vendor.userId}`,
        email: vendor.userEmail || vendor.userId,
        type: 'vendor',
        status,
        createdAt: vendor.createdAt,
        userId: vendor.userId,
        disabled: vendor.disabled
      });
    });

    // Sort by creation date (newest first)
    return allVendors.sort((a, b) => {
      const dateA = a.createdAt?._seconds || a.createdAt?.seconds || 0;
      const dateB = b.createdAt?._seconds || b.createdAt?.seconds || 0;
      return dateB - dateA;
    });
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

      {/* Unified Vendors List */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>
          רשימת ספקים ({getAllVendors().length})
        </h3>
        
        {loadingData ? (
          <p className={styles.loadingText}>טוען...</p>
        ) : getAllVendors().length === 0 ? (
          <p className={styles.emptyText}>אין ספקים או הזמנות</p>
        ) : (
          <div className={styles.list}>
            {getAllVendors().map(vendor => {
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
                        onClick={() => handleCancelInvite(vendor.id, vendor.email)}
                        className={styles.cancelButton}
                        title="בטל הזמנה"
                      >
                        ✕ בטל
                      </button>
                    )}
                    {!isInvite && (
                      <>
                        <button
                          onClick={() => handleToggleVendorStatus(vendor.userId!, vendor.disabled || false)}
                          className={isDisabled ? styles.enableButton : styles.disableButton}
                          title={isDisabled ? 'הפעל ספק' : 'השבת ספק'}
                        >
                          {isDisabled ? '✓ הפעל' : '⚠ השבת'}
                        </button>
                        <button
                          onClick={() => handleRemoveVendor(vendor.userId!)}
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

      {/* Vendor Logo Management */}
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
                onChange={handleLogoFileSelect}
                className={styles.input}
                disabled={uploadingLogo}
              />
              <button
                type="button"
                onClick={handleLogoUpload}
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
              onChange={handleToggleCarousel}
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
                      onClick={() => handleDeleteLogo(logo.id)}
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
          <strong>שים לב:</strong> ההזמנה תפוג אחרי 24 שעות.
        </p>
      </div>
    </div>
  );
};

export default VendorTab;

