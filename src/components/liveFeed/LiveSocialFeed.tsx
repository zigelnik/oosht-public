import React, { useMemo, useState } from 'react';
import { Post, PostComment } from './types';
import styles from './LiveSocialFeed.module.css';
import { Timestamp } from 'firebase/firestore';

interface LiveSocialFeedProps {
  posts: Post[];
  guestId: string;
  guestName: string;
  onLike: (postId: string) => Promise<void>;
  onAddComment: (postId: string, text: string) => Promise<void>;
  likeBusy: Record<string, boolean>;
  commentBusy: Record<string, boolean>;
  formatPostTime: (timestamp: Timestamp) => string;
}

const LiveSocialFeed = ({
  posts,
  guestId,
  onLike,
  onAddComment,
  likeBusy,
  commentBusy,
  formatPostTime
}: LiveSocialFeedProps) => {
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const visiblePosts = useMemo(() => {
    return posts.filter((post) => post.imageUrl);
  }, [posts]);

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

  if (!visiblePosts.length) {
    return (
      <div className={styles.feedContainer}>
        <div className={styles.emptyState}>
          אין עדיין תמונות באירוע - העלו את הראשונה!
        </div>
      </div>
    );
  }

  return (
    <div className={styles.feedContainer}>
      {visiblePosts.map((post) => {
        const liked = Boolean(post.likedBy?.includes(guestId));
        return (
          <article key={post.id} className={styles.postCard}>
            <div className={styles.postHeader}>
              <div>
                <div className={styles.guestName}>{post.guestName}</div>
                {post.createdAt && (
                  <div className={styles.timestamp}>
                    {formatPostTime(post.createdAt)}
                  </div>
                )}
              </div>
              <div className={styles.likeBadge}>
                ❤️ {post.likesCount ?? 0}
              </div>
            </div>

            <div className={styles.imageWrapper}>
              <img src={post.imageUrl} alt={post.guestName} loading="lazy" />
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
                {liked ? 'אהוב עליי' : 'אהבתי'}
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
      })}
    </div>
  );
};

export default LiveSocialFeed;

