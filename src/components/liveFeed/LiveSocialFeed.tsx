import React, { useMemo, useState, useEffect } from 'react';
import { EventData, Post, PostComment } from './types';
import styles from './LiveSocialFeed.module.css';
import { Timestamp } from 'firebase/firestore';

interface LiveSocialFeedProps {
  posts: Post[];
  guestId: string;
  onLike: (postId: string) => Promise<void>;
  onAddComment: (postId: string, text: string) => Promise<void>;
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
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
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

  const toggleComments = (postId: string) => {
    setExpandedComments((prev) => ({
      ...prev,
      [postId]: !prev[postId],
    }));
  };

  const handleCommentSubmit = async (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;
    await onAddComment(postId, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  const renderComments = (comments: PostComment[] = [], postId: string) => {
    if (!comments.length) {
      return (
        <div className={styles.emptyState}>
          היו הראשונים להגיב
        </div>
      );
    }

    const isExpanded = expandedComments[postId];
    const commentsToShow = isExpanded ? comments : comments.slice(-2);

    return (
      <>
        <div className={styles.commentsList}>
          {commentsToShow.map((comment) => (
            <div key={comment.id} className={styles.commentItem}>
              <div className={styles.commentMeta}>
                <span>{comment.guestName}</span>
                {comment.createdAt && (
                  <span>
                    {formatPostTime(comment.createdAt)}
                  </span>
                )}
              </div>
              <div className={styles.commentText}>{comment.text}</div>
            </div>
          ))}
        </div>
        {comments.length > 2 && (
          <button
            className={styles.commentsButton}
            onClick={() => toggleComments(postId)}
            type="button"
          >
            {isExpanded ? 'הראה פחות' : `ראה את כל ${comments.length} התגובות`}
          </button>
        )}
      </>
    );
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
            src="/assets/oosht_logo.svg" 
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
              <article key={post.id} className={styles.postCard}>
                <div className={styles.cardImageWrapper}>
                  <img src={post.imageUrl} alt={post.guestName} loading="lazy" />
                  <div className={styles.cardOverlay}>
                    <div>
                      <div className={styles.cardGuest}>{post.guestName}</div>
                      {post.createdAt && (
                        <div className={styles.cardTimestamp}>{formatPostTime(post.createdAt)}</div>
                      )}
                    </div>
                    <div className={styles.cardLikeBadge}>❤️ {post.likesCount ?? 0}</div>
                  </div>
                </div>

                {post.content && (
                  <p className={styles.caption}>{post.content}</p>
                )}

                <div className={styles.actions}>
                  <button
                    className={`${styles.likeButton} ${liked ? styles.liked : ''}`}
                    onClick={() => onLike(post.id)}
                    disabled={likeBusy[post.id]}
                    type="button"
                  >
                    {liked ? 'נאהב' : 'אהבתי'}
                    <span>{post.likesCount ?? 0}</span>
                  </button>
                  <button
                    className={styles.commentsButton}
                    onClick={() => toggleComments(post.id)}
                    type="button"
                  >
                    תגובות ({post.comments?.length ?? 0})
                  </button>
                </div>

                <div className={styles.commentsSection}>
                  {renderComments(post.comments, post.id)}
                  <div className={styles.commentForm}>
                    <input
                      className={styles.commentInput}
                      placeholder="כתבו תגובה..."
                      value={commentInputs[post.id] || ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      maxLength={300}
                    />
                    <button
                      className={styles.commentSubmit}
                      onClick={() => handleCommentSubmit(post.id)}
                      disabled={
                        commentBusy[post.id] ||
                        !commentInputs[post.id]?.trim()
                      }
                      type="button"
                    >
                      שלח
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

export default LiveSocialFeed;

