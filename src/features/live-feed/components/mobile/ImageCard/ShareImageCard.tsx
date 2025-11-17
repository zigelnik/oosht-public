import React from 'react';
import { Post, EventData } from '../../../types';
import styles from './ShareImageCard.module.css';

interface ShareImageCardProps {
  isOpen: boolean;
  onClose: () => void;
  post: Post;
  event?: EventData | null;
}

const ShareImageCard: React.FC<ShareImageCardProps> = ({
  isOpen,
  onClose,
  post,
  event,
}) => {
  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/live2/${post.eventId}`
    : '';

  const shareText = event?.name 
    ? `צפו בתמונה מ${event.type ? `ה${event.type}` : 'האירוע'} של ${event.name}${post.content ? ` - ${post.content}` : ''}`
    : `צפו בתמונה${post.content ? ` - ${post.content}` : ''}`;

  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(currentUrl);

  const shareLinks = {
    whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
    instagram: `https://www.instagram.com/`, // Instagram doesn't support direct sharing via URL
  };

  const handleShare = (platform: 'whatsapp' | 'facebook' | 'instagram', url: string) => {
    if (platform === 'instagram') {
      // Instagram doesn't support direct sharing, so we copy the image URL to clipboard
      if (post.imageUrl && navigator.clipboard) {
        navigator.clipboard.writeText(post.imageUrl).then(() => {
          alert('קישור התמונה הועתק ללוח. פתחו את Instagram והדביקו את הקישור.');
        });
      }
      return;
    }
    
    window.open(url, '_blank', 'width=600,height=400');
    onClose();
  };

  const handleCopyLink = async () => {
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(currentUrl);
        alert('הקישור הועתק ללוח!');
      } catch (err) {
        console.error('Failed to copy:', err);
      }
    }
  };

  return (
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>שתף תמונה</h2>
          <button className={styles.closeButton} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className={styles.modalContent}>
          {post.imageUrl && (
            <div className={styles.imagePreview}>
              <img src={post.imageUrl} alt={post.guestName} />
            </div>
          )}

          <div className={styles.shareInfo}>
            {event?.name && (
              <p className={styles.eventName}>
                {event.type ? `ה${event.type} של ` : ''}{event.name}
              </p>
            )}
            {post.content && (
              <p className={styles.caption}>{post.content}</p>
            )}
            {post.guestName && (
              <p className={styles.author}>תמונה: {post.guestName}</p>
            )}
          </div>

          <div className={styles.shareButtons}>
            <button
              className={styles.shareButton}
              onClick={() => handleShare('whatsapp', shareLinks.whatsapp)}
              type="button"
            >
              <div className={styles.shareIcon}>💬</div>
              <span>WhatsApp</span>
            </button>

            <button
              className={styles.shareButton}
              onClick={() => handleShare('facebook', shareLinks.facebook)}
              type="button"
            >
              <div className={styles.shareIcon}>📘</div>
              <span>Facebook</span>
            </button>

            <button
              className={styles.shareButton}
              onClick={() => handleShare('instagram', shareLinks.instagram)}
              type="button"
            >
              <div className={styles.shareIcon}>📷</div>
              <span>Instagram</span>
            </button>
          </div>

          <button
            className={styles.copyLinkButton}
            onClick={handleCopyLink}
            type="button"
          >
            העתק קישור
          </button>
        </div>
      </div>
    </>
  );
};

export default ShareImageCard;

