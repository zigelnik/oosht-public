/**
 * Vendor Tab Component
 * 
 * This component allows event owners to invite vendors by email.
 * Vendors receive a magic link to accept the invite and join the event.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import styles from '../../styles.module.css';
import { InviteForm } from './components/InviteForm';
import { VendorsList } from './components/VendorsList';
import { VendorLogoManagement } from './components/VendorLogoManagement';
import { Instructions } from './components/Instructions';
import { getAllVendors } from './utils';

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
      await loadData();

      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      // console.error('Error sending invite:', err);
      setError(err.message || 'Failed to send invite');
    } finally {
      setLoading(false);
    }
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
      await loadData();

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
      await loadData();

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
      await loadData();

      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      // console.error('Error toggling vendor status:', err);
      setError(err.message || 'Failed to update vendor status');
    }
  };

  const allVendors = getAllVendors(invites, vendors);

  return (
    <div className={styles.tabContent}>
      <InviteForm
        vendorEmail={vendorEmail}
        loading={loading}
        error={error}
        success={success}
        onEmailChange={setVendorEmail}
        onSubmit={handleSendInvite}
      />
      <VendorsList
        vendors={allVendors}
        loadingData={loadingData}
        onCancelInvite={handleCancelInvite}
        onToggleVendorStatus={handleToggleVendorStatus}
        onRemoveVendor={handleRemoveVendor}
      />
      <VendorLogoManagement
        vendorLogos={vendorLogos}
        carouselEnabled={carouselEnabled}
        uploadingLogo={uploadingLogo}
        logoFile={logoFile}
        error={error}
        success={success}
        onLogoFileSelect={handleLogoFileSelect}
        onLogoUpload={handleLogoUpload}
        onDeleteLogo={handleDeleteLogo}
        onToggleCarousel={handleToggleCarousel}
      />
      <Instructions />
    </div>
  );
};

export default VendorTab;
