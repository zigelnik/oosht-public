import React, { useState } from 'react';
import { PostComment } from '../../../types';
import { Timestamp } from 'firebase/firestore';
import styles from './ImagePostMessages.module.css';

interface ImagePostMessagesProps {
  comments: PostComment[];
  postId: string;
  commentInput: string;
  onCommentInputChange: (value: string) => void;
  onCommentSubmit: () => void;
  formatPostTime: (timestamp: Timestamp) => string;
  commentBusy: boolean;
  commentsDisabled?: boolean; // When true, hide comment form
}

const ImagePostMessages: React.FC<ImagePostMessagesProps> = ({
  comments,
  postId,
  commentInput,
  onCommentInputChange,
  onCommentSubmit,
  formatPostTime,
  commentBusy,
  commentsDisabled = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const hasComments = comments && comments.length > 0;
  const commentsToShow = expanded || !hasComments ? comments : comments.slice(-2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Prevent submission if comments are disabled
    if (commentsDisabled) {
      return;
    }
    if (commentInput.trim() && !commentBusy) {
      onCommentSubmit();
    }
  };

  return (
    <div className={styles.commentsSection}>
      {hasComments && (
        <div className={styles.commentsList}>
          {commentsToShow.map((comment) => (
            <div key={comment.id} className={styles.commentItem}>
              <div className={styles.commentContent}>
                <span className={styles.commentAuthor}>{comment.guestName}</span>
                <span className={styles.commentText}>{comment.text}</span>
              </div>
              {comment.createdAt && (
                <div className={styles.commentTime}>
                  {formatPostTime(comment.createdAt)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {comments.length > 2 && (
        <button
          className={styles.viewMoreButton}
          onClick={() => setExpanded(!expanded)}
          type="button"
        >
          {expanded
            ? 'הצג פחות'
            : `הצג את כל ${comments.length} התגובות`}
        </button>
      )}

      {!hasComments && !commentsDisabled && (
        <div className={styles.emptyComments}>
          <span>היו הראשונים להגיב</span>
        </div>
      )}

      {!commentsDisabled && (
        <form className={styles.commentForm} onSubmit={handleSubmit}>
          <input
            className={styles.commentInput}
            type="text"
            placeholder="הוסף תגובה..."
            value={commentInput}
            onChange={(e) => onCommentInputChange(e.target.value)}
            maxLength={300}
            disabled={commentBusy}
          />
          <button
            className={styles.commentSubmit}
            type="submit"
            disabled={commentBusy || !commentInput.trim()}
          >
            פרסם
          </button>
        </form>
      )}
    </div>
  );
};

export default ImagePostMessages;

