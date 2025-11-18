import React, { useState } from 'react';
import { Post, EventData } from '../../../types';
import { Timestamp } from 'firebase/firestore';
import LikeButton from '../LikeButton';
import ImagePostMessages from './ImagePostMessages';
import ShareImageCard from './ShareImageCard';
import styles from './ImageCard.module.css';

interface ImageCardProps {
  post: Post;
  guestId: string;
  liked: boolean;
  onLike: () => void;
  onAddComment: (text: string) => void;
  onReply?: (text: string, parentCommentId: string) => void;
  likeBusy: boolean;
  commentBusy: boolean;
  formatPostTime: (timestamp: Timestamp) => string;
  commentInput: string;
  onCommentInputChange: (value: string) => void;
  event?: EventData | null;
  commentsDisabled?: boolean;
}

const ImageCard: React.FC<ImageCardProps> = ({
  post,
  guestId,
  liked,
  onLike,
  onAddComment,
  onReply,
  likeBusy,
  commentBusy,
  formatPostTime,
  commentInput,
  onCommentInputChange,
  event,
  commentsDisabled = false,
}) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [commentsExpanded, setCommentsExpanded] = useState(false);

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
      // Get signed download URL from API
      const response = await fetch('/api/r2/download-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageUrl: post.imageUrl }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to generate download URL' }));
        throw new Error(errorData.error || 'Failed to generate download URL');
      }
      
      const { downloadUrl } = await response.json();
      
      if (!downloadUrl) {
        throw new Error('No download URL received');
      }
      
      // Extract filename from original URL
      const urlParts = post.imageUrl.split('/');
      let originalFilename = urlParts[urlParts.length - 1];
      
      // Remove query parameters if present
      if (originalFilename.includes('?')) {
        originalFilename = originalFilename.split('?')[0];
      }
      
      // Determine file extension from filename
      let extension = 'jpg';
      if (originalFilename.includes('.')) {
        const ext = originalFilename.split('.').pop()?.toLowerCase();
        if (ext && ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext)) {
          extension = ext;
        }
      }
      
      // Use original filename if it has extension, otherwise construct one
      const filename = originalFilename.includes('.') 
        ? originalFilename 
        : `${post.guestName || 'image'}.${extension}`;
      
      // Try direct download first (works better for cross-origin)
      try {
        // Create a temporary link and trigger download
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = filename;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // If direct download doesn't work, fall back to blob method
        setTimeout(() => {
          setIsDownloading(false);
        }, 1000);
        return;
      } catch (directError) {
        console.warn('Direct download failed, trying blob method:', directError);
      }
      
      // Fallback: Fetch as blob (for browsers that need it)
      const imageResponse = await fetch(downloadUrl, {
        mode: 'cors',
        credentials: 'omit',
      });
      
      if (!imageResponse.ok) {
        throw new Error(`Failed to fetch image: ${imageResponse.status} ${imageResponse.statusText}`);
      }
      
      // Get Content-Type from response headers
      const contentType = imageResponse.headers.get('Content-Type') || 'image/jpeg';
      
      // Get the blob
      const blob = await imageResponse.blob();
      
      // Update extension based on Content-Type if filename doesn't have one
      if (!originalFilename.includes('.')) {
        if (contentType.includes('png')) extension = 'png';
        else if (contentType.includes('webp')) extension = 'webp';
        else if (contentType.includes('gif')) extension = 'gif';
        else if (contentType.includes('bmp')) extension = 'bmp';
      }
      
      const finalFilename = originalFilename.includes('.') 
        ? originalFilename 
        : `${post.guestName || 'image'}.${extension}`;
      
      // Create a new blob with the correct MIME type
      const typedBlob = new Blob([blob], { type: contentType });
      
      // Create blob URL and download link
      const blobUrl = URL.createObjectURL(typedBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = finalFilename;
      link.style.display = 'none';
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 100);
      
    } catch (error) {
      console.error('Error downloading image:', error);
      alert('שגיאה בהורדת התמונה. אנא נסו שוב.');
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
          <img src="/assets/icons/live-feed/download.png" alt="Download" className={styles.actionIcon} />
        </button>
        {!commentsDisabled && (
          <button
            className={styles.actionButton}
            onClick={() => setCommentsExpanded(!commentsExpanded)}
            type="button"
            aria-label={commentsExpanded ? "Hide comments" : "Show comments"}
            style={{ position: 'relative' }}
          >
            <img src="/assets/icons/live-feed/speech-bubble.png" alt="Comments" className={styles.actionIcon} />
            {(post.comments?.length || 0) > 0 && (
              <span className={styles.commentBadge}>
                {post.comments?.length || 0}
              </span>
            )}
          </button>
        )}
        <button
          className={styles.actionButton}
          onClick={() => setShowShareModal(true)}
          type="button"
          aria-label="Share image"
        >
          <img src="/assets/icons/live-feed/share.png" alt="Share" className={styles.actionIcon} />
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
      {commentsExpanded && (
        <ImagePostMessages
          comments={post.comments || []}
          postId={post.id}
          commentInput={commentInput}
          onCommentInputChange={onCommentInputChange}
          onCommentSubmit={handleCommentSubmit}
          onReply={onReply}
          formatPostTime={formatPostTime}
          commentBusy={commentBusy}
          commentsDisabled={commentsDisabled}
        />
      )}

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

