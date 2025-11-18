import React, { useMemo, useState, useEffect } from 'react';
import { EventData, Post } from '../../../types';
import ImageCard from '../ImageCard';
import styles from './LiveSocialFeed.module.css';
import { Timestamp } from 'firebase/firestore';

interface LiveSocialFeedProps {
  posts: Post[];
  guestId: string;
  onLike: (postId: string) => Promise<void>;
  onAddComment: (postId: string, text: string, parentCommentId?: string) => Promise<void>;
  likeBusy: Record<string, boolean>;
  commentBusy: Record<string, boolean>;
  formatPostTime: (timestamp: Timestamp) => string;
  event?: EventData | null;
}

const LiveSocialFeed = ({
  posts,
  guestId,
  onLike,
  onAddComment,
  likeBusy,
  commentBusy,
  formatPostTime,
  event
}: LiveSocialFeedProps) => {
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const visiblePosts = useMemo(() => {
    return posts.filter((post) => post.imageUrl);
  }, [posts]);

  // Format date in DD/MM/YYYY format
  const formatDateDDMMYYYY = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Format event title: "ה{eventType} של {eventName}"
  const formatEventTitle = (eventType: string | undefined, eventName: string | undefined) => {
    if (!eventType || !eventName) return eventName || 'הגלריה';
    return `ה${eventType} של ${eventName}`;
  };

  const handleCommentSubmit = async (postId: string, text: string) => {
    if (!text.trim()) return;
    await onAddComment(postId, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  const handleReply = async (postId: string, text: string, parentCommentId: string) => {
    if (!text.trim()) return;
    await onAddComment(postId, text, parentCommentId);
  };

  const totalPosts = visiblePosts.length;

  const getViewportClass = (baseClass: string) => {
    return `${styles[baseClass]} ${isMobile ? styles.mobile : styles.desktop}`;
  };

  return (
    <div className={styles.page}>
      {/* Header - Matching Gallery Style */}
      <div className={getViewportClass('header')}>
        {/* Logo */}
        <div className={getViewportClass('logoContainer')}>
          <img 
            src="/assets/icons/logos/oosht_logo.svg" 
            alt="Oosht" 
            className={getViewportClass('logo')}
          />
        </div>

        <div className={getViewportClass('headerContainer')}>
          {/* Center Section - Profile & Event Info */}
          <div className={getViewportClass('headerCenterSection')}>
            {/* Profile Section */}
            <div className={styles.profileSection}>
              {/* Profile Picture */}
              {event?.designSettings?.bgImgUrl ? (
                <img
                  src={event.designSettings.bgImgUrl}
                  alt={event.name || 'event'}
                  className={getViewportClass('profilePicture')}
                />
              ) : (
                <div className={getViewportClass('profilePicturePlaceholder')}>
                  📸
                </div>
              )}
              
              {/* Event Name */}
              <h1 className={getViewportClass('eventName')}>
                {formatEventTitle(event?.type, event?.name)}
              </h1>
            </div>

            {/* Event Info Layout */}
            <div className={getViewportClass('eventInfoLayout')}>
              <div className={styles.infoItem}>
                <span className={styles.infoText}>
                  {event?.date && formatDateDDMMYYYY(event.date)}
                </span>
              </div>

              <div className={getViewportClass('infoSeparator')} />

              <div className={styles.infoItem}>
                <span className={styles.infoText}>{event?.location || ''}</span>
              </div>

              <div className={getViewportClass('infoSeparator')} />

              <div className={styles.infoItem}>
                <span className={styles.infoText}> {totalPosts} קבצים </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.feedContainer}>
        {visiblePosts.length === 0 ? (
          <div className={styles.emptyState}>
            אין עדיין תמונות באירוע - העלו את הראשונה!
          </div>
        ) : (
          visiblePosts.map((post) => {
            const liked = Boolean(post.likedBy?.includes(guestId));
            return (
              <ImageCard
                key={post.id}
                post={post}
                guestId={guestId}
                liked={liked}
                onLike={() => onLike(post.id)}
                onAddComment={(text) => handleCommentSubmit(post.id, text)}
                onReply={(text, parentCommentId) => handleReply(post.id, text, parentCommentId)}
                likeBusy={likeBusy[post.id] || false}
                commentBusy={commentBusy[post.id] || false}
                formatPostTime={formatPostTime}
                commentInput={commentInputs[post.id] || ''}
                onCommentInputChange={(value) =>
                  setCommentInputs((prev) => ({
                    ...prev,
                    [post.id]: value,
                  }))
                }
                event={event}
                commentsDisabled={event?.imageCommentsDisabled ?? false}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

export default LiveSocialFeed;

