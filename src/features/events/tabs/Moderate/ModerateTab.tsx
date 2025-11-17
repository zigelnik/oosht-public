/**
 * Moderation Tab Component
 * 
 * This component provides functionality for event managers to moderate posts.
 * It includes:
 * - A toggle to enable/disable image upload approval requirements
 * - A toggle to disable comments on images
 * - A real-time list of ALL pending posts (vendor and guest) awaiting approval
 * - Functions to approve or reject posts with thumbnails
 * 
 * Note: Uses Firestore real-time listeners to automatically update when new posts are pending
 */

import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { EventData, Post } from '@/features/live-feed';
import { useAuth } from '@/hooks/useAuth';

interface ModerateTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
}

const ModerateTab: React.FC<ModerateTabProps> = ({ event, isEditing, formData, handleInputChange }) => {
  const { user } = useAuth();
  const [pendingPosts, setPendingPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [postToReject, setPostToReject] = useState<Post | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);

  // Toggle the image comments disabled setting
  const handleToggleImageCommentsDisabled = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    // Update local form state to reflect immediately in the UI
    handleInputChange({
      target: {
        name: 'imageCommentsDisabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately so live page logic picks it up
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { imageCommentsDisabled: checked });
      }
    } catch (err) {
      // console.error('Error updating image comments disabled setting:', err);
    }
  };

  // Toggle the image moderation setting
  const handleToggleImageModeration = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    // Update local form state to reflect immediately in the UI
    handleInputChange({
      target: {
        name: 'imageModerationEnabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately so live page logic picks it up
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { imageModerationEnabled: checked });
      }
    } catch (err) {
      // console.error('Error updating image moderation setting:', err);
    }
  };

  // Toggle the profanity filter setting
  const handleToggleProfanityFilter = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    // Update local form state to reflect immediately in the UI
    handleInputChange({
      target: {
        name: 'profanityFilterEnabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately so live page logic picks it up
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { profanityFilterEnabled: checked });
      }
    } catch (err) {
      // console.error('Error updating profanity filter setting:', err);
    }
  };

  // Toggle the vendor moderation setting
  const handleToggleVendorModeration = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    // Update local form state to reflect immediately in the UI
    handleInputChange({
      target: {
        name: 'vendorModerationEnabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately so vendor upload logic picks it up
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { vendorModerationEnabled: checked });
      }
    } catch (err) {
      // console.error('Error updating vendor moderation setting:', err);
    }
  };

  // Toggle the gallery upload disabled setting
  const handleToggleGalleryUploadDisabled = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    // Update local form state to reflect immediately in the UI
    handleInputChange({
      target: {
        name: 'galleryUploadDisabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately so live page logic picks it up
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { galleryUploadDisabled: checked });
      }
    } catch (err) {
      // console.error('Error updating gallery upload disabled setting:', err);
    }
  };

  // Set up real-time listener for pending posts
  useEffect(() => {
    if (!event?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Create a real-time query for pending posts
      const postsRef = collection(db, 'posts');
      const pendingPostsQuery = query(
        postsRef,
        where('eventId', '==', event.id),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );

      // Set up real-time listener
      const unsubscribe = onSnapshot(
        pendingPostsQuery,
        (snapshot) => {
          const fetchedPosts: Post[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            fetchedPosts.push({
              id: doc.id,
              ...data
            } as Post);
          });
          setPendingPosts(fetchedPosts);
          setIsLoading(false);
        },
        (err) => {
          // console.error('Error fetching pending posts:', err);
          setError('Failed to load pending posts');
          setIsLoading(false);
        }
      );

      // Cleanup subscription on unmount
      return () => unsubscribe();
    } catch (err: any) {
      // console.error('Error setting up pending posts listener:', err);
      setError(err.message || 'Failed to load pending posts');
      setIsLoading(false);
    }
  }, [event?.id]);

  // Handle approving a post
  const handleApprovePost = async (postId: string) => {
    if (!user?.uid) return;
    
    setProcessing(postId);
    setError(null);
    try {
      const response = await fetch('/api/posts/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          status: 'approved',
          userId: user.uid
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to approve post');
      }

      // Posts will automatically update via the real-time listener
    } catch (err: any) {
      // console.error('Error approving post:', err);
      setError(err.message || 'Failed to approve post');
    } finally {
      setProcessing(null);
    }
  };

  // Handle rejecting a post - opens modal
  const handleRejectPost = (post: Post) => {
    setPostToReject(post);
  };

  // Confirm rejection and perform the action
  const confirmReject = async () => {
    if (!postToReject || !user?.uid) return;
    
    setIsRejecting(true);
    setProcessing(postToReject.id);
    setError(null);
    try {
      const response = await fetch('/api/posts/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: postToReject.id,
          status: 'rejected',
          userId: user.uid
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to reject post');
      }

      // Close modal
      setPostToReject(null);
      // Posts will automatically update via the real-time listener
    } catch (err: any) {
      // console.error('Error rejecting post:', err);
      setError(err.message || 'Failed to reject post');
    } finally {
      setIsRejecting(false);
      setProcessing(null);
    }
  };

  // Cancel rejection
  const cancelReject = () => {
    setPostToReject(null);
  };

  // Derived state
  const imageModerationEnabled = formData?.imageModerationEnabled ?? event?.imageModerationEnabled ?? false;
  const vendorModerationEnabled = formData?.vendorModerationEnabled ?? event?.vendorModerationEnabled ?? true; // Default to true (require approval)
  const maxTextPostsPerGuest = formData?.maxTextPostsPerGuest ?? event?.maxTextPostsPerGuest ?? 5;
  const maxPhotoPostsPerGuest = formData?.maxPhotoPostsPerGuest ?? event?.maxPhotoPostsPerGuest ?? 5;
  const imageTransitionSpeed = formData?.imageTransitionSpeed ?? event?.imageTransitionSpeed ?? 2000;
  const profanityFilterEnabled = formData?.profanityFilterEnabled ?? event?.profanityFilterEnabled ?? true;
  const galleryUploadDisabled = formData?.galleryUploadDisabled ?? event?.galleryUploadDisabled ?? true; // Default to true (gallery disabled by default)
  const imageCommentsDisabled = formData?.imageCommentsDisabled ?? event?.imageCommentsDisabled ?? false; // Default to false (comments enabled by default)

  // Handle limit changes
  const handleLimitChange = async (field: 'maxTextPostsPerGuest' | 'maxPhotoPostsPerGuest', value: number) => {
    // Validate value
    const numValue = Math.max(0, Math.min(100, Math.floor(value))); // Between 0 and 100
    
    // Update local form state
    handleInputChange({
      target: {
        name: field,
        value: numValue,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { [field]: numValue });
      }
    } catch (err) {
      // console.error(`Error updating ${field}:`, err);
    }
  };

  // Handle transition speed change
  const handleTransitionSpeedChange = async (value: number) => {
    // Validate value: between 500ms (0.5s) and 30000ms (30s)
    const numValue = Math.max(500, Math.min(30000, Math.floor(value)));
    
    // Update local form state
    handleInputChange({
      target: {
        name: 'imageTransitionSpeed',
        value: numValue,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { imageTransitionSpeed: numValue });
      }
    } catch (err) {
      // console.error('Error updating imageTransitionSpeed:', err);
    }
  };

  // Styles
  const containerStyle: React.CSSProperties = {
    padding: '20px 0',
    direction: 'rtl',
    textAlign: 'right',
    fontFamily: 'Assistant, sans-serif'
  };

  const sectionStyle: React.CSSProperties = {
    direction: 'rtl',
    marginBottom: '30px',
    fontFamily: 'Assistant, sans-serif'
  };

  const toggleContainerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '15px',
    backgroundColor: '#f9f9f9',
    borderRadius: '8px',
    marginBottom: '20px',
    justifyContent: 'flex-start', // Toggles on the left
    direction: 'ltr', // LTR for toggle positioning
    fontFamily: 'Assistant, sans-serif'
  };

  const toggleStyle: React.CSSProperties = {
    position: 'relative',
    display: 'inline-block',
    width: '60px',
    height: '30px'
  };

  const toggleInputStyle: React.CSSProperties = {
    opacity: 0,
    width: 0,
    height: 0
  };

  const toggleSliderStyle = (enabled: boolean): React.CSSProperties => ({
    position: 'absolute',
    cursor: 'pointer',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: enabled ? '#4CAF50' : '#ccc',
    transition: '0.4s',
    borderRadius: '34px',
    opacity: 1
  });

  const sliderBeforeStyle = (enabled: boolean): React.CSSProperties => ({
    position: 'absolute',
    content: '""',
    height: '22px',
    width: '22px',
    left: enabled ? '34px' : '4px',
    bottom: '4px',
    backgroundColor: 'white',
    transition: '0.4s',
    borderRadius: '50%'
  });

  const gridContainerStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '16px',
    marginTop: '20px',
    fontFamily: 'Assistant, sans-serif'
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#fff',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    transition: 'box-shadow 0.2s',
    fontFamily: 'Assistant, sans-serif'
  };

  const thumbnailContainerStyle: React.CSSProperties = {
    width: '100%',
    height: '150px',
    backgroundColor: '#f5f5f5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  };

  const thumbnailStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  };

  const textContentStyle: React.CSSProperties = {
    padding: '12px',
    fontSize: '14px',
    color: '#666',
    minHeight: '80px',
    backgroundColor: '#fafafa',
    fontFamily: 'Assistant, sans-serif'
  };

  const cardBodyStyle: React.CSSProperties = {
    padding: '12px',
    fontFamily: 'Assistant, sans-serif'
  };

  const metaInfoStyle: React.CSSProperties = {
    fontSize: '12px',
    color: '#999',
    marginBottom: '8px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontFamily: 'Assistant, sans-serif'
  };

  const buttonContainerStyle: React.CSSProperties = {
    display: 'flex',
    gap: '8px',
    marginTop: '8px'
  };

  const approveButtonStyle: React.CSSProperties = {
    flex: 1,
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    padding: '8px 12px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    fontFamily: 'Assistant, sans-serif'
  };

  const rejectButtonStyle: React.CSSProperties = {
    flex: 1,
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    padding: '8px 12px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    fontFamily: 'Assistant, sans-serif'
  };

  const badgeStyle: React.CSSProperties = {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: 'bold',
    backgroundColor: '#e3f2fd',
    color: '#1976d2',
    marginLeft: '8px',
    fontFamily: 'Assistant, sans-serif'
  };

  const errorBannerStyle: React.CSSProperties = {
    padding: '12px',
    backgroundColor: '#ffebee',
    color: '#c62828',
    borderRadius: '4px',
    marginBottom: '16px',
    fontFamily: 'Assistant, sans-serif'
  };

  const rejectModalStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  };

  const rejectModalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '30px',
    maxWidth: '400px',
    width: '90%',
    textAlign: 'center',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
    direction: 'rtl',
    fontFamily: 'Assistant, sans-serif'
  };

  const rejectModalTitleStyle: React.CSSProperties = {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '20px',
    color: '#333',
    fontFamily: 'Assistant, sans-serif'
  };

  const rejectModalButtonsStyle: React.CSSProperties = {
    display: 'flex',
    gap: '15px',
    justifyContent: 'center',
  };

  const rejectModalButtonStyle: React.CSSProperties = {
    padding: '12px 24px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
    fontFamily: 'Assistant, sans-serif'
  };

  const rejectModalButtonYesStyle: React.CSSProperties = {
    backgroundColor: '#f44336',
    color: 'white',
  };

  const rejectModalButtonNoStyle: React.CSSProperties = {
    backgroundColor: '#6c757d',
    color: 'white',
  };

  const rejectModalButtonDisabledStyle: React.CSSProperties = {
    opacity: 0.6,
    cursor: 'not-allowed',
  };

  // Format date for display
  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    try {
      const date = timestamp._seconds 
        ? new Date(timestamp._seconds * 1000)
        : timestamp.toDate 
        ? timestamp.toDate() 
        : new Date(timestamp);
      return new Intl.DateTimeFormat('he-IL', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    } catch {
      return '';
    }
  };

  return (
    <div style={containerStyle}>
      {/* Image Uploads Moderation Toggle */}
      <div style={sectionStyle}>
        <div style={toggleContainerStyle}>
          <div style={toggleStyle}>
            <input
              type="checkbox"
              style={toggleInputStyle}
              checked={imageModerationEnabled}
              onChange={handleToggleImageModeration}
              id="imageModerationToggle"
            />
            <label 
              htmlFor="imageModerationToggle" 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                cursor: 'pointer' 
              }}
            >
              <span style={toggleSliderStyle(imageModerationEnabled)}>
                <span style={sliderBeforeStyle(imageModerationEnabled)}></span>
              </span>
            </label>
          </div>
          <div onClick={() => document.getElementById('imageModerationToggle')?.click()} style={{ cursor: 'pointer', textAlign: 'right', flex: 1, fontFamily: 'Assistant, sans-serif' }}>
            <strong style={{ fontFamily: 'Assistant, sans-serif' }}>הפעל אישור העלאת תמונות</strong>
            <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>
              לחיצה על כפתור זה תאפשר לאשר תמונות ידנית לפני שהם עולות לממשק
            </p>
          </div>
        </div>
      </div>

      {/* Profanity Filter Toggle */}
      <div style={sectionStyle}>
        <div style={toggleContainerStyle}>
          <div style={toggleStyle}>
            <input
              type="checkbox"
              style={toggleInputStyle}
              checked={profanityFilterEnabled}
              onChange={handleToggleProfanityFilter}
              id="profanityFilterToggle"
            />
            <label 
              htmlFor="profanityFilterToggle" 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                cursor: 'pointer' 
              }}
            >
              <span style={toggleSliderStyle(profanityFilterEnabled)}>
                <span style={sliderBeforeStyle(profanityFilterEnabled)}></span>
              </span>
            </label>
          </div>
          <div onClick={() => document.getElementById('profanityFilterToggle')?.click()} style={{ cursor: 'pointer', textAlign: 'right', flex: 1, fontFamily: 'Assistant, sans-serif' }}>
            <strong style={{ fontFamily: 'Assistant, sans-serif' }}>הפעל סינון תוכן גס</strong>
            <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>
              סינון אוטומטי של הודעות המכילות שפה גסה או תוכן לא הולם
            </p>
          </div>
        </div>
      </div>

      {/* Vendor Moderation Toggle */}
      <div style={sectionStyle}>
        <div style={toggleContainerStyle}>
          <div style={toggleStyle}>
            <input
              type="checkbox"
              style={toggleInputStyle}
              checked={vendorModerationEnabled}
              onChange={handleToggleVendorModeration}
              id="vendorModerationToggle"
            />
            <label 
              htmlFor="vendorModerationToggle" 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                cursor: 'pointer' 
              }}
            >
              <span style={toggleSliderStyle(vendorModerationEnabled)}>
                <span style={sliderBeforeStyle(vendorModerationEnabled)}></span>
              </span>
            </label>
          </div>
          <div onClick={() => document.getElementById('vendorModerationToggle')?.click()} style={{ cursor: 'pointer', textAlign: 'right', flex: 1, fontFamily: 'Assistant, sans-serif' }}>
            <strong style={{ fontFamily: 'Assistant, sans-serif' }}>הפעל אישור העלאת תמונות מספקים</strong>
            <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>
              {vendorModerationEnabled 
                ? 'תמונות מספקים יופיעו כפוסטים ממתינים לאישור עם תצוגה מקדימה'
                : 'תמונות מספקים יעלו ישירות לאירוע ללא צורך באישור'}
            </p>
          </div>
        </div>
      </div>

      {/* Gallery Upload Disabled Toggle */}
      <div style={sectionStyle}>
        <div style={toggleContainerStyle}>
          <div style={toggleStyle}>
            <input
              type="checkbox"
              style={toggleInputStyle}
              checked={galleryUploadDisabled}
              onChange={handleToggleGalleryUploadDisabled}
              id="galleryUploadDisabledToggle"
            />
            <label 
              htmlFor="galleryUploadDisabledToggle" 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                cursor: 'pointer' 
              }}
            >
              <span style={toggleSliderStyle(galleryUploadDisabled)}>
                <span style={sliderBeforeStyle(galleryUploadDisabled)}></span>
              </span>
            </label>
          </div>
          <div onClick={() => document.getElementById('galleryUploadDisabledToggle')?.click()} style={{ cursor: 'pointer', textAlign: 'right', flex: 1, fontFamily: 'Assistant, sans-serif' }}>
            <strong style={{ fontFamily: 'Assistant, sans-serif' }}>הגבל העלאת תמונות מגלריה</strong>
            <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>
              {galleryUploadDisabled 
                ? 'אורחים יוכלו להעלות תמונות רק באמצעות מצלמה (לא מגלריה)'
                : 'אורחים יוכלו להעלות תמונות גם מגלריה וגם באמצעות מצלמה'}
            </p>
          </div>
        </div>
      </div>

      {/* Image Comments Disabled Toggle */}
      <div style={sectionStyle}>
        <div style={toggleContainerStyle}>
          <div style={toggleStyle}>
            <input
              type="checkbox"
              style={toggleInputStyle}
              checked={imageCommentsDisabled}
              onChange={handleToggleImageCommentsDisabled}
              id="imageCommentsDisabledToggle"
            />
            <label 
              htmlFor="imageCommentsDisabledToggle" 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                cursor: 'pointer' 
              }}
            >
              <span style={toggleSliderStyle(imageCommentsDisabled)}>
                <span style={sliderBeforeStyle(imageCommentsDisabled)}></span>
              </span>
            </label>
          </div>
          <div onClick={() => document.getElementById('imageCommentsDisabledToggle')?.click()} style={{ cursor: 'pointer', textAlign: 'right', flex: 1, fontFamily: 'Assistant, sans-serif' }}>
            <strong style={{ fontFamily: 'Assistant, sans-serif' }}>השבת תגובות על תמונות</strong>
            <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>
              {imageCommentsDisabled 
                ? 'אורחים לא יוכלו להגיב על תמונות'
                : 'אורחים יוכלו להגיב על תמונות'}
            </p>
          </div>
        </div>
      </div>

      {/* Guest Post Limits Section */}
      <div style={sectionStyle}>
        <h3 style={{ marginBottom: '15px', fontFamily: 'Assistant, sans-serif' }}>הגבלות העלאה לאורחים</h3>
        <div style={{ ...toggleContainerStyle, flexDirection: 'column', alignItems: 'flex-start', gap: '15px' }}>
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', direction: 'rtl' }}>
            <label style={{ fontSize: '16px', fontWeight: 'bold', textAlign: 'right', fontFamily: 'Assistant, sans-serif' }}>
              מספר מקסימלי של הודעות טקסט לאורח:
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={maxTextPostsPerGuest}
              onChange={(e) => handleLimitChange('maxTextPostsPerGuest', parseInt(e.target.value) || 0)}
              style={{
                width: '80px',
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '16px',
                textAlign: 'center',
                direction: 'ltr',
                fontFamily: 'Assistant, sans-serif'
              }}
            />
            <span style={{ fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>הודעות</span>
          </div>
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', direction: 'rtl' }}>
            <label style={{ fontSize: '16px', fontWeight: 'bold', textAlign: 'right', fontFamily: 'Assistant, sans-serif' }}>
              מספר מקסימלי של תמונות לאורח:
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={maxPhotoPostsPerGuest}
              onChange={(e) => handleLimitChange('maxPhotoPostsPerGuest', parseInt(e.target.value) || 0)}
              style={{
                width: '80px',
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '16px',
                textAlign: 'center',
                direction: 'ltr',
                fontFamily: 'Assistant, sans-serif'
              }}
            />
            <span style={{ fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>תמונות</span>
          </div>
          <p style={{ margin: '0', fontSize: '13px', color: '#666', textAlign: 'right', width: '100%', fontFamily: 'Assistant, sans-serif' }}>
            הערכים שתגדיר כאן יוצגו במסך ההסבר לאורחים בעת הכניסה ללייב צ'אט.
          </p>
        </div>
      </div>

      {/* Image Transition Speed Section */}
      <div style={sectionStyle}>
        <h3 style={{ marginBottom: '15px', fontFamily: 'Assistant, sans-serif' }}>מהירות מעבר בין תמונות</h3>
        <div style={{ ...toggleContainerStyle, flexDirection: 'column', alignItems: 'flex-start', gap: '15px' }}>
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', direction: 'rtl' }}>
            <label style={{ fontSize: '16px', fontWeight: 'bold', textAlign: 'right', fontFamily: 'Assistant, sans-serif' }}>
              זמן מעבר בין תמונות (שניות):
            </label>
            <input
              type="number"
              min="0.5"
              max="30"
              step="0.5"
              value={(imageTransitionSpeed / 1000).toFixed(1)}
              onChange={(e) => {
                const seconds = parseFloat(e.target.value) || 2;
                handleTransitionSpeedChange(seconds * 1000); // Convert to milliseconds
              }}
              style={{
                width: '80px',
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '16px',
                textAlign: 'center',
                direction: 'ltr',
                fontFamily: 'Assistant, sans-serif'
              }}
            />
            <span style={{ fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>שניות</span>
          </div>
          <p style={{ margin: '0', fontSize: '13px', color: '#666', textAlign: 'right', width: '100%', fontFamily: 'Assistant, sans-serif' }}>
            הגדר את הזמן בין מעברי תמונות בקרוסלה. טווח: 0.5 עד 30 שניות (ברירת מחדל: 2 שניות).
          </p>
        </div>
      </div>

      {/* Pending Posts Section - Always visible */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0, fontFamily: 'Assistant, sans-serif' }}>פוסטים ממתינים לאישור</h3>
          {pendingPosts.length > 0 && (
            <span style={{ 
              backgroundColor: '#ffc107', 
              color: '#000', 
              padding: '4px 12px', 
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 'bold',
              fontFamily: 'Assistant, sans-serif'
            }}>
              {pendingPosts.length} ממתינים
            </span>
          )}
        </div>

        {error && (
          <div style={errorBannerStyle}>
            {error}
          </div>
        )}
        
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#999', fontFamily: 'Assistant, sans-serif' }}>
            טוען פוסטים ממתינים...
          </div>
        ) : pendingPosts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
            <p style={{ color: '#999', margin: 0, fontFamily: 'Assistant, sans-serif' }}>אין פוסטים ממתינים לאישור 🎉</p>
          </div>
        ) : (
          <div style={gridContainerStyle}>
            {pendingPosts.map(post => (
              <div key={post.id} style={cardStyle}>
                {/* Thumbnail or Text Content */}
                {post.type === 'image' && post.imageUrl ? (
                  <div style={thumbnailContainerStyle}>
                    <img src={post.imageUrl} alt="Post content" style={thumbnailStyle} />
                  </div>
                ) : (
                  <div style={textContentStyle}>
                    {post.content || 'תוכן טקסט'}
                  </div>
                )}
                
                {/* Card Body */}
                <div style={cardBodyStyle}>
                  <div style={metaInfoStyle}>
                    <div>
                      <strong style={{ fontFamily: 'Assistant, sans-serif' }}>{post.guestName}</strong>
                      {post.uploaderType === 'VENDOR_UPLOADER' && (
                        <span style={badgeStyle}>🏢 ספק</span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', fontFamily: 'Assistant, sans-serif' }}>📅 {formatDate(post.createdAt)}</div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div style={buttonContainerStyle}>
                    <button 
                      onClick={() => handleApprovePost(post.id)}
                      disabled={processing === post.id}
                      style={{
                        ...approveButtonStyle,
                        opacity: processing === post.id ? 0.6 : 1,
                        cursor: processing === post.id ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {processing === post.id ? '...' : '✓ אשר'}
                    </button>
                    <button 
                      onClick={() => handleRejectPost(post)}
                      disabled={processing === post.id}
                      style={{
                        ...rejectButtonStyle,
                        opacity: processing === post.id ? 0.6 : 1,
                        cursor: processing === post.id ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {processing === post.id ? '...' : '✗ דחה'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Confirmation Modal */}
      {postToReject && (
        <div style={rejectModalStyle}>
          <div style={rejectModalContentStyle}>
            <div style={rejectModalTitleStyle}>
              האם אתה בטוח שברצונך לדחות פוסט זה?
            </div>
            <div style={rejectModalButtonsStyle}>
              <button
                style={{
                  ...rejectModalButtonStyle,
                  ...rejectModalButtonYesStyle,
                  ...(isRejecting ? rejectModalButtonDisabledStyle : {})
                }}
                onClick={confirmReject}
                disabled={isRejecting}
              >
                {isRejecting ? 'דוחה...' : 'כן'}
              </button>
              <button
                style={{
                  ...rejectModalButtonStyle,
                  ...rejectModalButtonNoStyle
                }}
                onClick={cancelReject}
                disabled={isRejecting}
              >
                לא
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModerateTab; 