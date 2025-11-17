/**
 * Post Creation Modal component that allows users to create new posts.
 * Supports gallery uploads and camera capture,
 * with image preview, validation, and dynamic styling based on event theme.
 */
import React from 'react';
import { PostCreationModalProps } from './types';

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
  showCaptionInput = false
}: PostCreationModalProps & { modalType?: 'gallery' | 'camera' }) => {

  if (!isOpen) return null;

  // Check if guest has reached photo post limit (for photo modals)
  const hasReachedPhotoLimit = !isAuthenticated && remainingPhotoPosts <= 0;

  // Handle camera capture
  const handleCameraCapture = () => {
    if (fileInputRef.current) {
      // Set capture attribute for camera access
      fileInputRef.current.setAttribute('capture', 'environment');
      fileInputRef.current.click();
    }
  };

  // Handle gallery upload
  const handleGalleryUpload = () => {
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
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={modalContentStyle} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '600', color: '#333' }}>
            {getModalTitle()}
          </h3>
          <button 
            onClick={onClose}
            style={{ 
              background: 'none', 
              border: 'none', 
              fontSize: '24px', 
              cursor: 'pointer',
              color: '#666',
              padding: '4px'
            }}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div>
          <p style={{ 
            margin: '0 0 15px', 
            fontWeight: '500', 
            color: '#555',
            textAlign: 'right',
            fontSize: '14px'
          }}>
            מפרסם בתור: {guestName}
          </p>

          {/* Show remaining photo posts counter for guests */}
          {!isAuthenticated && (
            <div style={{
              margin: '0 0 15px',
              fontSize: '14px',
              textAlign: 'right',
              fontWeight: '500',
              backgroundColor: '#5a3d99',
              padding: '10px 15px',
              borderRadius: '8px'
            }}>
              {remainingPhotoPosts > 0 ? (
                <>
                  <span style={{ color: 'white' }}>נותרו </span>
                  <span style={{ color: '#f4066b', fontWeight: '700' }}>{remainingPhotoPosts}</span>
                  <span style={{ color: 'white' }}> תמונות להעלות</span>
                </>
              ) : (
                <span style={{ color: '#e74c3c', fontWeight: '600' }}>הגעת למגבלת התמונות</span>
              )}
            </div>
          )}
          
          <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Image upload section */}
            <div style={{ marginBottom: '20px' }}>
              <div style={{ marginBottom: '15px' }}>
                <input
                  type="file"
                  onChange={handleImageSelect}
                  accept="image/jpeg,image/jpg,image/png,image/webp,image/bmp"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  id="image-upload"
                />
                
                {/* Different buttons based on modal type */}
                {modalType === 'camera' ? (
                  <button
                    type="button"
                    onClick={handleCameraCapture}
                    disabled={hasReachedPhotoLimit}
                    style={{
                      ...combinedStyles.buttonStyle,
                      backgroundColor: '#f4066b',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      borderRadius: '12px',
                      padding: '12px 20px',
                      fontSize: '16px',
                      opacity: hasReachedPhotoLimit ? 0.6 : 1,
                      cursor: hasReachedPhotoLimit ? 'not-allowed' : 'pointer'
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
                    style={{
                      ...combinedStyles.buttonStyle,
                      backgroundColor: '#f4066b',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      borderRadius: '12px',
                      padding: '12px 20px',
                      fontSize: '16px',
                      opacity: hasReachedPhotoLimit ? 0.6 : 1,
                      cursor: hasReachedPhotoLimit ? 'not-allowed' : 'pointer'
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
                    style={{
                      ...combinedStyles.buttonStyle,
                      backgroundColor: '#f4066b',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      borderRadius: '12px',
                      padding: '12px 20px',
                      fontSize: '16px'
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
                
                {/* <span style={{ 
                  marginRight: '15px', 
                  fontSize: '13px', 
                  color: '#666',
                  display: 'block',
                  marginTop: '8px',
                  textAlign: 'right'
                }}>
                  ללא הגבלת גודל – נטען לאחסון ענן
                </span> */}
              </div>
              
              {imagePreview && (
                <div style={{ 
                  marginTop: '15px', 
                  position: 'relative',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                }}>
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    style={{ 
                      maxWidth: '100%', 
                      maxHeight: '250px', 
                      width: '100%',
                      objectFit: 'cover',
                      display: 'block' 
                    }} 
                  />
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    style={{
                      position: 'absolute',
                      top: '10px',
                      left: '10px',
                      backgroundColor: 'rgba(0,0,0,0.7)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '32px',
                      height: '32px',
                      cursor: 'pointer',
                      fontSize: '18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.3s ease'
                    }}
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
            
            {/* Caption input section */}
            {showCaptionInput && (
              <div style={{ marginBottom: '20px' }}>
                <label 
                  htmlFor="post-caption"
                  style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: 600,
                    color: '#333',
                    textAlign: 'right'
                  }}
                >
                  מה תרצו שכולם יקראו? <span style={{ color: '#999', fontWeight: 400 }}>(אופציונלי)</span>
                </label>
                <textarea
                  id="post-caption"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  rows={3}
                  placeholder="הוסיפו ברכה קצרה (עד 50 תווים)"
                  style={{
                    width: '100%',
                    borderRadius: '12px',
                    border: '1px solid #dcdcdc',
                    padding: '12px',
                    fontSize: '14px',
                    resize: 'none',
                    direction: 'rtl',
                    fontFamily: 'inherit'
                  }}
                  maxLength={50}
                />
                <div style={{ 
                  textAlign: 'left',
                  fontSize: '12px',
                  color: '#888',
                  marginTop: '4px'
                }}>
                  {newMessage.length}/50
                </div>
              </div>
            )}
            
            {/* Upload progress bar */}
            {(isSending && uploadProgress > 0) && (
              <div style={{ 
                marginBottom: '20px',
                backgroundColor: '#f3f4f6',
                borderRadius: '8px',
                padding: '12px',
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#333',
                }}>
                  <span>{uploadStatus || `מעלה... ${Math.round(uploadProgress)}%`}</span>
                  <span>{Math.round(uploadProgress)}%</span>
                </div>
                <div style={{
                  width: '100%',
                  height: '8px',
                  backgroundColor: '#e5e7eb',
                  borderRadius: '4px',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    width: `${uploadProgress}%`,
                    height: '100%',
                    backgroundColor: '#f4066b',
                    transition: 'width 0.3s ease',
                    borderRadius: '4px',
                  }} />
                </div>
              </div>
            )}
            
            {/* Error messages */}
            {(moderationError || imageError) && (
              <div style={{ 
                color: '#e74c3c', 
                marginBottom: '20px',
                backgroundColor: '#fef2f2',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '14px',
                textAlign: 'right',
                border: '1px solid #fecaca'
              }}>
                {moderationError || imageError}
              </div>
            )}
            
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              gap: '12px',
              marginTop: '10px'
            }}>
              <button 
                type="submit" 
                disabled={isSending || !(selectedImage || imagePreview) || hasReachedPhotoLimit || !!imageError}
                style={{
                  backgroundColor: '#f4066b',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '12px 24px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  opacity: (isSending || !(selectedImage || imagePreview) || hasReachedPhotoLimit || !!imageError) ? 0.6 : 1
                }}
              >
                {isSending ? 'שולח...' : hasReachedPhotoLimit ? 'הגעת למגבלה' : imageError ? 'תמונה לא תקינה' : 'שלח'}
              </button>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '12px 24px',
                  border: '2px solid #e0e0e0',
                  borderRadius: '12px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontSize: '16px',
                  color: '#666',
                  fontWeight: '500',
                  transition: 'all 0.3s ease'
                }}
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
