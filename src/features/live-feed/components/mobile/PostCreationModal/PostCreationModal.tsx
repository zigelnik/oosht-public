/**
 * Post Creation Modal component that allows users to create new posts.
 * Supports gallery uploads and camera capture,
 * with image preview, validation, and dynamic styling based on event theme.
 */
import React from 'react';
import { PostCreationModalProps } from '../../../types';
import styles from './PostCreationModal.module.css';

const PostCreationModal = ({
  isOpen,
  onClose,
  onSubmit,
  guestName,
  newMessage,
  setNewMessage,
  selectedImage,
  handleImageSelect,
  clearSelectedImage,
  imagePreview,
  isSending,
  moderationError,
  imageError,
  fileInputRef,
  combinedStyles,
  MAX_IMAGE_SIZE,
  modalType = 'gallery', // Default to gallery since we removed text
  remainingPosts = Infinity,
  remainingPhotoPosts = Infinity,
  isAuthenticated = false,
  uploadProgress = 0,
  uploadStatus = null,
  showCaptionInput = false,
  onCancelUpload
}: PostCreationModalProps & { modalType?: 'gallery' | 'camera' }) => {

  if (!isOpen) return null;

  // Handle modal close with upload cancellation
  const handleClose = () => {
    // If upload is in progress, cancel it
    if (isSending && onCancelUpload) {
      onCancelUpload();
    }
    onClose();
  };

  // Check if guest has reached photo post limit (for photo modals)
  // Event managers have Infinity, so they won't be affected by this check
  const hasReachedPhotoLimit = remainingPhotoPosts !== Infinity && remainingPhotoPosts <= 0;

  // Handle camera capture
  const handleCameraCapture = () => {
    // Check limit before opening file picker
    if (hasReachedPhotoLimit) {
      return;
    }
    if (fileInputRef.current) {
      // Set capture attribute for camera access
      fileInputRef.current.setAttribute('capture', 'environment');
      fileInputRef.current.click();
    }
  };

  // Handle gallery upload
  const handleGalleryUpload = () => {
    // Check limit before opening file picker
    if (hasReachedPhotoLimit) {
      return;
    }
    if (fileInputRef.current) {
      // Remove capture attribute for gallery access
      fileInputRef.current.removeAttribute('capture');
      fileInputRef.current.click();
    }
  };

  // Modal overlay
  const modalOverlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(5px)'
  };

  // Modal content style
  const modalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
    borderRadius: '16px',
    padding: '24px',
    width: '90%',
    maxWidth: '500px',
    position: 'relative',
    direction: 'rtl'
  };

  // Get the modal title based on type
  const getModalTitle = () => {
    switch (modalType) {
      case 'camera':
        return 'צלם תמונה חדשה';
      case 'gallery':
        return 'העלה תמונה מהגלריה';
      default:
        return 'העלה תמונה';
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={handleClose}>
      <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>
            {getModalTitle()}
          </h3>
          <button 
            onClick={handleClose}
            className={styles.closeButton}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div>
          <p className={styles.publisherInfo}>
            מפרסם בתור: {guestName}
          </p>

          {/* Show remaining photo posts counter for guests (not event managers) */}
          {remainingPhotoPosts !== Infinity && (
            <div className={styles.remainingPostsCounter}>
              {remainingPhotoPosts > 0 ? (
                <>
                  <span className={styles.remainingPostsText}>נותרו </span>
                  <span className={styles.remainingPostsNumber}>{remainingPhotoPosts}</span>
                  <span className={styles.remainingPostsText}> תמונות להעלות</span>
                </>
              ) : (
                <span className={styles.remainingPostsLimit}>הגעת למגבלת התמונות המותרות</span>
              )}
            </div>
          )}
          
          <form onSubmit={onSubmit} className={styles.form}>
            {/* Image upload section */}
            <div className={styles.imageUploadSection}>
              <div className={styles.uploadButtonContainer}>
                <input
                  type="file"
                  onChange={handleImageSelect}
                  accept="image/jpeg,image/jpg,image/png,image/webp,image/bmp"
                  ref={fileInputRef}
                  className={styles.fileInput}
                  id="image-upload"
                />
                
                {/* Different buttons based on modal type */}
                {modalType === 'camera' ? (
                  <button
                    type="button"
                    onClick={handleCameraCapture}
                    disabled={hasReachedPhotoLimit}
                    className={styles.uploadButton}
                    style={{
                      ...combinedStyles.buttonStyle,
                      backgroundColor: '#f4066b',
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M23 19C23 19.5304 22.7893 20.0391 22.4142 20.4142C22.0391 20.7893 21.5304 21 21 21H3C2.46957 21 1.96086 20.7893 1.58579 20.4142C1.21071 20.0391 1 19.5304 1 19V8C1 7.46957 1.21071 6.96086 1.58579 6.58579C1.96086 6.21071 2.46957 6 3 6H7L9 3H15L17 6H21C21.5304 6 22.0391 6.21071 22.4142 6.58579C22.7893 6.96086 23 7.46957 23 8V19Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="13" r="4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    צלם תמונה
                  </button>
                ) : modalType === 'gallery' ? (
                  <button
                    type="button"
                    onClick={handleGalleryUpload}
                    disabled={hasReachedPhotoLimit}
                    className={styles.uploadButton}
                    style={{
                      ...combinedStyles.buttonStyle,
                      backgroundColor: '#f4066b',
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="3" y="3" width="18" height="18" rx="2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="8.5" cy="8.5" r="1.5" fill="white"/>
                      <path d="M21 15L16 10L5 21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    בחר מהגלריה
                  </button>
                ) : (
                  <label 
                    htmlFor="image-upload" 
                    className={styles.uploadButton}
                    style={{
                      ...combinedStyles.buttonStyle,
                      backgroundColor: '#f4066b',
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="3" y="3" width="18" height="18" rx="2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="8.5" cy="8.5" r="1.5" fill="white"/>
                      <path d="M21 15L16 10L5 21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    בחר תמונה
                  </label>
                )}
              </div>
              
              {imagePreview && (
                <div className={styles.imagePreviewContainer}>
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    className={styles.imagePreview}
                  />
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    className={styles.removeImageButton}
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
            
            {/* Caption input section */}
            {showCaptionInput && (
              <div className={styles.captionSection}>
                <label 
                  htmlFor="post-caption"
                  className={styles.captionLabel}
                >
                  מה תרצו לאחל? <span className={styles.captionLabelOptional}>(אופציונלי)</span>
                </label>
                <textarea
                  id="post-caption"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  rows={3}
                  placeholder="הוסיפו ברכה קצרה (עד 50 תווים)"
                  className={styles.captionTextarea}
                  maxLength={50}
                />
                <div className={styles.captionCharCount}>
                  {newMessage.length}/50
                </div>
              </div>
            )}
            
            {/* Upload progress bar */}
            {(isSending && uploadProgress > 0) && (
              <div className={styles.progressContainer}>
                <div className={styles.progressHeader}>
                  <span>{uploadStatus || `מעלה... ${Math.round(uploadProgress)}%`}</span>
                  <span>{Math.round(uploadProgress)}%</span>
                </div>
                <div className={styles.progressBarContainer}>
                  <div 
                    className={styles.progressBar}
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
            
            {/* Error messages */}
            {(moderationError || imageError) && (
              <div className={styles.errorMessage}>
                {moderationError || imageError}
              </div>
            )}
            
            <div className={styles.buttonContainer}>
              <button 
                type="submit" 
                disabled={isSending || !(selectedImage || imagePreview) || hasReachedPhotoLimit || !!imageError}
                className={styles.submitButton}
              >
                {isSending ? 'שולח...' : hasReachedPhotoLimit ? 'הגעת למגבלה' : imageError ? 'תמונה לא תקינה' : 'שלח'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className={styles.cancelButton}
              >
                ביטול
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PostCreationModal;

