import React, { useState } from 'react';
import { Post, EventData } from './types';
import { Timestamp } from 'firebase/firestore';
import LikeButton from './LikeButton';
import ImagePostMessages from './ImagePostMessages';
import ShareImageCard from './ShareImageCard';
import styles from './ImageCard.module.css';

interface ImageCardProps {
  post: Post;
  guestId: string;
  liked: boolean;
  onLike: () => void;
  onAddComment: (text: string) => void;
  likeBusy: boolean;
  commentBusy: boolean;
  formatPostTime: (timestamp: Timestamp) => string;
  commentInput: string;
  onCommentInputChange: (value: string) => void;
  event?: EventData | null;
}

const ImageCard: React.FC<ImageCardProps> = ({
  post,
  guestId,
  liked,
  onLike,
  onAddComment,
  likeBusy,
  commentBusy,
  formatPostTime,
  commentInput,
  onCommentInputChange,
  event,
}) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleCommentSubmit = () => {
    if (commentInput.trim()) {
      onAddComment(commentInput.trim());
      onCommentInputChange('');
    }
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!post.imageUrl || isDownloading) return;
    
    setIsDownloading(true);
    
    try {
      const response = await fetch('/api/r2/download-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageUrl: post.imageUrl }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate download URL');
      }
      
      const { downloadUrl } = await response.json();
      
      // Fetch the image as a blob
      const imageResponse = await fetch(downloadUrl);
      if (!imageResponse.ok) {
        throw new Error('Failed to fetch image');
      }
      
      const blob = await imageResponse.blob();
      
      // Extract filename from URL or use guest name
      const urlParts = post.imageUrl.split('/');
      const originalFilename = urlParts[urlParts.length - 1];
      const filename = originalFilename || `${post.guestName || 'image'}.jpg`;
      
      // Create blob URL and download link
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      link.style.display = 'none';
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 100);
      
    } catch (error) {
      console.error('Error downloading image:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <article className={styles.imageCard}>
      {/* Post Header */}
      <div className={styles.postHeader}>
        <div className={styles.postHeaderContent}>
          <div className={styles.avatar}>
            {post.guestName.charAt(0).toUpperCase()}
          </div>
          <div className={styles.postHeaderInfo}>
            <span className={styles.postAuthor}>{post.guestName}</span>
            {post.createdAt && (
              <span className={styles.postTime}>{formatPostTime(post.createdAt)}</span>
            )}
          </div>
        </div>
      </div>

      {/* Image */}
      <div className={styles.imageContainer}>
        <img
          src={post.imageUrl}
          alt={`Post by ${post.guestName}`}
          loading="lazy"
          className={styles.postImage}
        />
      </div>

      {/* Actions Section */}
      <div className={styles.actionsSection}>
        <LikeButton
          liked={liked}
          likesCount={post.likesCount ?? 0}
          onClick={onLike}
          disabled={likeBusy}
        />
        <button
          className={styles.actionButton}
          onClick={handleDownload}
          disabled={isDownloading}
          type="button"
          aria-label="Download image"
        >
          <img src="/assets/download.png" alt="Download" className={styles.actionIcon} />
        </button>
        <button
          className={styles.actionButton}
          onClick={() => setShowShareModal(true)}
          type="button"
          aria-label="Share image"
        >
          <img src="/assets/share.png" alt="Share" className={styles.actionIcon} />
        </button>
      </div>

      {/* Caption */}
      {post.content && (
        <div className={styles.captionSection}>
          <span className={styles.captionAuthor}>{post.guestName}</span>
          <span className={styles.captionText}>{post.content}</span>
        </div>
      )}

      {/* Comments */}
      <ImagePostMessages
        comments={post.comments || []}
        postId={post.id}
        commentInput={commentInput}
        onCommentInputChange={onCommentInputChange}
        onCommentSubmit={handleCommentSubmit}
        formatPostTime={formatPostTime}
        commentBusy={commentBusy}
      />

      {/* Share Modal */}
      {showShareModal && (
        <ShareImageCard
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          post={post}
          event={event}
        />
      )}
    </article>
  );
};

export default ImageCard;

