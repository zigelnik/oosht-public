import React, { useState, useMemo } from 'react';
import { PostComment } from '../../../types';
import { Timestamp } from 'firebase/firestore';
import styles from './ImagePostMessages.module.css';

interface ImagePostMessagesProps {
  comments: PostComment[];
  postId: string;
  commentInput: string;
  onCommentInputChange: (value: string) => void;
  onCommentSubmit: () => void;
  onReply?: (text: string, parentCommentId: string) => void;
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
  onReply,
  formatPostTime,
  commentBusy,
  commentsDisabled = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());

  // Separate top-level comments from replies
  const { topLevelComments, repliesByParent } = useMemo(() => {
    const topLevel: PostComment[] = [];
    const replies: Record<string, PostComment[]> = {};

    comments.forEach((comment) => {
      if (comment.parentCommentId) {
        if (!replies[comment.parentCommentId]) {
          replies[comment.parentCommentId] = [];
        }
        replies[comment.parentCommentId].push(comment);
      } else {
        topLevel.push(comment);
      }
    });

    // Sort replies by createdAt
    Object.keys(replies).forEach((parentId) => {
      replies[parentId].sort((a, b) => {
        const aTime = a.createdAt?.toMillis() || 0;
        const bTime = b.createdAt?.toMillis() || 0;
        return aTime - bTime;
      });
    });

    return { topLevelComments: topLevel, repliesByParent: replies };
  }, [comments]);

  const hasComments = topLevelComments.length > 0;
  const commentsToShow = expanded || !hasComments ? topLevelComments : topLevelComments.slice(-2);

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

  const handleReplyClick = (commentId: string) => {
    if (commentsDisabled) return;
    setReplyingTo(replyingTo === commentId ? null : commentId);
    if (!expandedReplies.has(commentId)) {
      setExpandedReplies(new Set([...expandedReplies, commentId]));
    }
    if (!replyInputs[commentId]) {
      setReplyInputs({ ...replyInputs, [commentId]: '' });
    }
  };

  const handleReplySubmit = (e: React.FormEvent, parentCommentId: string) => {
    e.preventDefault();
    if (commentsDisabled || !onReply) return;
    const replyText = replyInputs[parentCommentId]?.trim();
    if (replyText && !commentBusy) {
      onReply(replyText, parentCommentId);
      setReplyInputs({ ...replyInputs, [parentCommentId]: '' });
      setReplyingTo(null);
    }
  };

  const toggleReplies = (commentId: string) => {
    const newExpanded = new Set(expandedReplies);
    if (newExpanded.has(commentId)) {
      newExpanded.delete(commentId);
    } else {
      newExpanded.add(commentId);
    }
    setExpandedReplies(newExpanded);
  };

  const getReplyCount = (commentId: string) => {
    return repliesByParent[commentId]?.length || 0;
  };

  const getRepliesForComment = (commentId: string) => {
    return repliesByParent[commentId] || [];
  };

  return (
    <div className={styles.commentsSection}>
      {hasComments && (
        <div className={styles.commentsList}>
          {commentsToShow.map((comment) => {
            const replyCount = getReplyCount(comment.id);
            const replies = getRepliesForComment(comment.id);
            const isRepliesExpanded = expandedReplies.has(comment.id);
            const isReplying = replyingTo === comment.id;

            return (
              <div key={comment.id} className={styles.commentItem}>
                <div className={styles.commentContent}>
                  <span className={styles.commentAuthor}>{comment.guestName}</span>
                  <span className={styles.commentText}>{comment.text}</span>
                </div>
                <div className={styles.commentActions}>
                  {comment.createdAt && (
                    <div className={styles.commentTime}>
                      {formatPostTime(comment.createdAt)}
                    </div>
                  )}
                  {!commentsDisabled && (
                    <button
                      className={styles.replyButton}
                      onClick={() => handleReplyClick(comment.id)}
                      type="button"
                      disabled={commentBusy}
                    >
                      הגב
                    </button>
                  )}
                </div>

                {/* Replies Section */}
                {replyCount > 0 && (
                  <div className={styles.repliesSection}>
                    {isRepliesExpanded && (
                      <div className={styles.repliesList}>
                        {replies.map((reply) => (
                          <div key={reply.id} className={styles.replyItem}>
                            <div className={styles.replyContent}>
                              <span className={styles.replyAuthor}>{reply.guestName}</span>
                              <span className={styles.replyText}>{reply.text}</span>
                            </div>
                            {reply.createdAt && (
                              <div className={styles.replyTime}>
                                {formatPostTime(reply.createdAt)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      className={styles.viewRepliesButton}
                      onClick={() => toggleReplies(comment.id)}
                      type="button"
                    >
                      {isRepliesExpanded
                        ? 'הסתר תגובות'
                        : `הצג ${replyCount} ${replyCount === 1 ? 'תגובה' : 'תגובות'}`}
                    </button>
                  </div>
                )}

                {/* Reply Input Form */}
                {isReplying && !commentsDisabled && onReply && (
                  <form
                    className={styles.replyForm}
                    onSubmit={(e) => handleReplySubmit(e, comment.id)}
                  >
                    <input
                      className={styles.replyInput}
                      type="text"
                      placeholder={`הגב ל-${comment.guestName}...`}
                      value={replyInputs[comment.id] || ''}
                      onChange={(e) =>
                        setReplyInputs({ ...replyInputs, [comment.id]: e.target.value })
                      }
                      maxLength={300}
                      disabled={commentBusy}
                    />
                    <button
                      className={styles.replySubmit}
                      type="submit"
                      disabled={commentBusy || !replyInputs[comment.id]?.trim()}
                    >
                      פרסם
                    </button>
                    <button
                      className={styles.replyCancel}
                      type="button"
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyInputs({ ...replyInputs, [comment.id]: '' });
                      }}
                    >
                      ביטול
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      {topLevelComments.length > 2 && (
        <button
          className={styles.viewMoreButton}
          onClick={() => setExpanded(!expanded)}
          type="button"
        >
          {expanded
            ? 'הצג פחות'
            : `הצג את כל ${topLevelComments.length} התגובות`}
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

