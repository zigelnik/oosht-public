/**
 * Moderation Tab Component
 * 
 * This component provides functionality for event managers to moderate posts.
 * It includes:
 * - A toggle to enable/disable post approval requirements
 * - A list of pending posts awaiting approval
 * - Functions to approve or reject posts
 */

import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { EventData, Post } from '@/components/liveFeed/types';

interface ModerateTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
}

const ModerateTab: React.FC<ModerateTabProps> = ({ event, isEditing, formData, handleInputChange }) => {
  const [pendingPosts, setPendingPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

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

  // Fetch pending posts for this event
  useEffect(() => {
    if (!event?.id) return;

    setIsLoading(true);
    
    // Create a query for pending posts for this event
    const postsRef = collection(db, 'posts');
    const pendingPostsQuery = query(
      postsRef,
      where('eventId', '==', event.id),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );

    // Set up real-time listener for pending posts
    const unsubscribe = onSnapshot(pendingPostsQuery, (snapshot) => {
      const posts: Post[] = [];
      snapshot.forEach((doc) => {
        posts.push({ id: doc.id, ...doc.data() } as Post);
      });
      setPendingPosts(posts);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching pending posts:", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [event?.id]);

  // Handle approving a post
  const handleApprovePost = async (postId: string) => {
    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, {
        status: 'approved'
      });
    } catch (error) {
      console.error("Error approving post:", error);
    }
  };

  // Handle rejecting a post
  const handleRejectPost = async (postId: string) => {
    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, {
        status: 'rejected'
      });
    } catch (error) {
      console.error("Error rejecting post:", error);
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

  const pendingPostStyle: React.CSSProperties = {
    padding: '15px',
    margin: '10px 0',
    backgroundColor: '#f9f9f9',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
  };

  const pendingPostHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  };

  const pendingPostContentStyle: React.CSSProperties = {
    margin: '10px 0'
  };

  const pendingPostImageStyle: React.CSSProperties = {
    maxWidth: '100%',
    maxHeight: '200px',
    marginTop: '10px',
    borderRadius: '4px'
  };

  const buttonContainerStyle: React.CSSProperties = {
    display: 'flex',
    gap: '10px',
    marginTop: '10px'
  };

  const approveButtonStyle: React.CSSProperties = {
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer'
  };

  const rejectButtonStyle: React.CSSProperties = {
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer'
  };

  // Format date for display
  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return new Intl.DateTimeFormat('he-IL', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div style={containerStyle}>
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

      {moderationEnabled && (
        <div style={sectionStyle}>
          <h3>פוסטים ממתינים</h3>
          
          {isLoading ? (
            <p>טוען פוסטים ממתינים...</p>
          ) : pendingPosts.length === 0 ? (
            <p>אין פוסטים ממתינים לאישור</p>
          ) : (
            pendingPosts.map(post => (
              <div key={post.id} style={pendingPostStyle}>
                <div style={pendingPostHeaderStyle}>
                  <span><strong>{post.guestName}</strong> • {formatDate(post.createdAt)}</span>
                  <span>סוג: {post.type}</span>
                </div>
                
                <div style={pendingPostContentStyle}>
                  {post.content && <p>{post.content}</p>}
                  {post.type === 'image' && post.imageUrl && (
                    <img src={post.imageUrl} alt="Post content" style={pendingPostImageStyle} />
                  )}
                </div>
                
                <div style={buttonContainerStyle}>
                  <button 
                    onClick={() => handleApprovePost(post.id)}
                    style={approveButtonStyle}
                  >
                    אשר
                  </button>
                  <button 
                    onClick={() => handleRejectPost(post.id)}
                    style={rejectButtonStyle}
                  >
                    דחה
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default ModerateTab; 