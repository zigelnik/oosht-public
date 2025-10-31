/**
 * Moderation Tab Component
 * 
 * This component provides functionality for event managers to moderate posts.
 * It includes:
 * - A toggle to enable/disable post approval requirements
 * - A list of ALL pending posts (vendor and guest) awaiting approval
 * - Functions to approve or reject posts with thumbnails
 */

import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { EventData, Post } from '@/components/liveFeed/types';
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

  // Toggle the moderation setting
  const handleToggleModeration = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    // Update local form state to reflect immediately in the UI
    handleInputChange({
      target: {
        name: 'moderationEnabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    // Persist immediately so live page logic picks it up
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { moderationEnabled: checked });
      }
    } catch (err) {
      console.error('Error updating moderation setting:', err);
    }
  };

  // Fetch pending posts using API
  const loadPendingPosts = async () => {
    if (!event?.id || !user?.uid) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/posts/pending?eventId=${event.id}&userId=${user.uid}`);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to load pending posts');
      }
      const data = await response.json();
      setPendingPosts(data.posts || []);
    } catch (err: any) {
      console.error('Error loading pending posts:', err);
      setError(err.message || 'Failed to load pending posts');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.uid && event?.id) {
      loadPendingPosts();
    }
  }, [event?.id, user?.uid]);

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

      // Reload pending posts
      await loadPendingPosts();
    } catch (err: any) {
      console.error('Error approving post:', err);
      setError(err.message || 'Failed to approve post');
    } finally {
      setProcessing(null);
    }
  };

  // Handle rejecting a post
  const handleRejectPost = async (postId: string) => {
    if (!user?.uid) return;
    if (!confirm('האם אתה בטוח שברצונך לדחות פוסט זה?')) return;
    
    setProcessing(postId);
    setError(null);
    try {
      const response = await fetch('/api/posts/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          status: 'rejected',
          userId: user.uid
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to reject post');
      }

      // Reload pending posts
      await loadPendingPosts();
    } catch (err: any) {
      console.error('Error rejecting post:', err);
      setError(err.message || 'Failed to reject post');
    } finally {
      setProcessing(null);
    }
  };

  // Derived state
  const moderationEnabled = formData?.moderationEnabled ?? event?.moderationEnabled ?? false;

  // Styles
  const containerStyle: React.CSSProperties = {
    padding: '20px 0',
    direction: 'rtl',
    textAlign: 'right'
  };

  const sectionStyle: React.CSSProperties = {
    marginBottom: '30px'
  };

  const toggleContainerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '15px',
    backgroundColor: '#f9f9f9',
    borderRadius: '8px',
    marginBottom: '20px',
    justifyContent: 'flex-end',
    direction: 'ltr'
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

  const toggleSliderStyle: React.CSSProperties = {
    position: 'absolute',
    cursor: 'pointer',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: moderationEnabled ? '#4CAF50' : '#ccc',
    transition: '0.4s',
    borderRadius: '34px',
    opacity: 1
  };

  const sliderBeforeStyle: React.CSSProperties = {
    position: 'absolute',
    content: '""',
    height: '22px',
    width: '22px',
    left: moderationEnabled ? '34px' : '4px',
    bottom: '4px',
    backgroundColor: 'white',
    transition: '0.4s',
    borderRadius: '50%'
  };

  const gridContainerStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '16px',
    marginTop: '20px'
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#fff',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    transition: 'box-shadow 0.2s'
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
    backgroundColor: '#fafafa'
  };

  const cardBodyStyle: React.CSSProperties = {
    padding: '12px'
  };

  const metaInfoStyle: React.CSSProperties = {
    fontSize: '12px',
    color: '#999',
    marginBottom: '8px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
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
    fontWeight: 'bold'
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
    fontWeight: 'bold'
  };

  const badgeStyle: React.CSSProperties = {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: 'bold',
    backgroundColor: '#e3f2fd',
    color: '#1976d2',
    marginLeft: '8px'
  };

  const errorBannerStyle: React.CSSProperties = {
    padding: '12px',
    backgroundColor: '#ffebee',
    color: '#c62828',
    borderRadius: '4px',
    marginBottom: '16px'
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
      {/* Moderation Toggle */}
      <div style={sectionStyle}>
        <div style={toggleContainerStyle}>
          <div style={toggleStyle}>
            <input
              type="checkbox"
              style={toggleInputStyle}
              checked={moderationEnabled}
              onChange={handleToggleModeration}
              id="moderationToggle"
            />
            <label 
              htmlFor="moderationToggle" 
              style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                cursor: 'pointer' 
              }}
            >
              <span style={toggleSliderStyle}>
                <span style={sliderBeforeStyle}></span>
              </span>
            </label>
          </div>
          <div onClick={() => document.getElementById('moderationToggle')?.click()} style={{ cursor: 'pointer', textAlign: 'right' }}>
            <strong>הפעל אישור פוסטים</strong>
            <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666' }}>
              לחיצה על כפתור זה תאפשר לאשר פוסטים ידנית לפני שהם עולים לממשק.
            </p>
          </div>
        </div>
      </div>

      {/* Pending Posts Section - Always visible */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0 }}>פוסטים ממתינים לאישור</h3>
          {pendingPosts.length > 0 && (
            <span style={{ 
              backgroundColor: '#ffc107', 
              color: '#000', 
              padding: '4px 12px', 
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 'bold'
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
          <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
            טוען פוסטים ממתינים...
          </div>
        ) : pendingPosts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
            <p style={{ color: '#999', margin: 0 }}>אין פוסטים ממתינים לאישור 🎉</p>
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
                      <strong>{post.guestName}</strong>
                      {post.uploaderType === 'VENDOR_UPLOADER' && (
                        <span style={badgeStyle}>🏢 ספק</span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px' }}>📅 {formatDate(post.createdAt)}</div>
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
                      onClick={() => handleRejectPost(post.id)}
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
    </div>
  );
};

export default ModerateTab; 