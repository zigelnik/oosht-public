/**
 * Post Creation Modal component that allows users to create new posts.
 * Supports text messages, gallery uploads, and camera capture,
 * with image preview, validation, and dynamic styling based on event theme.
 */
import React, { useEffect, useState } from 'react';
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
  modalType = 'text' // Add modalType prop to determine which tab to show
}: PostCreationModalProps & { modalType?: 'text' | 'gallery' | 'camera' }) => {
  const [activeTab, setActiveTab] = useState<'message' | 'photo'>(modalType === 'text' ? 'message' : 'photo');

  // Keep the active tab in sync with modal type across openings
  useEffect(() => {
    setActiveTab(modalType === 'text' ? 'message' : 'photo');
  }, [modalType, isOpen]);

  if (!isOpen) return null;

  // Switch tabs in modal
  const switchTab = (tab: 'message' | 'photo') => {
    setActiveTab(tab);
  };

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

  // Tab styles
  const tabsStyle: React.CSSProperties = {
    display: 'flex',
    borderBottom: '1px solid #e0e0e0',
    marginBottom: '20px',
    borderRadius: '8px 8px 0 0',
    overflow: 'hidden'
  };

  const tabStyle: React.CSSProperties = {
    padding: '12px 20px',
    cursor: 'pointer',
    backgroundColor: '#f8f9fa',
    border: 'none',
    fontSize: '16px',
    color: '#666',
    flex: 1,
    textAlign: 'center',
    transition: 'all 0.3s ease'
  };

  const activeTabStyle: React.CSSProperties = {
    ...tabStyle,
    backgroundColor: '#f4066b',
    color: 'white',
    fontWeight: '600'
  };

  // Get the modal title based on type
  const getModalTitle = () => {
    switch (modalType) {
      case 'camera':
        return 'צלם תמונה חדשה';
      case 'gallery':
        return 'העלה תמונה מהגלריה';
      default:
        return 'צור פוסט חדש';
    }
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={modalContentStyle} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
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
          <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '600', color: '#333' }}>
            {getModalTitle()}
          </h3>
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
          
          {/* Only show tabs if it's a general post creation */}
          {modalType === 'text' && (
            <div style={tabsStyle}>
              <button 
                style={activeTab === 'message' ? activeTabStyle : tabStyle}
                onClick={() => switchTab('message')}
              >
                הודעת טקסט
              </button>
              <button 
                style={activeTab === 'photo' ? activeTabStyle : tabStyle}
                onClick={() => switchTab('photo')}
              >
                העלאת תמונה
              </button>
            </div>
          )}
          
          <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Text tab */}
            {(activeTab === 'message' || modalType === 'text') && modalType !== 'camera' && modalType !== 'gallery' && (
              <textarea
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                style={{
                  ...combinedStyles.inputStyle,
                  height: '120px',
                  marginBottom: '20px',
                  resize: 'vertical',
                  borderRadius: '12px',
                  border: '2px solid #e0e0e0',
                  padding: '16px',
                  fontSize: '16px',
                  fontFamily: 'inherit',
                  direction: 'rtl'
                }}
                placeholder="כתוב כאן את ההודעה שלך..."
              />
            )}
            
            {/* Image tab */}
            {(activeTab === 'photo' || modalType === 'gallery' || modalType === 'camera') && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ marginBottom: '15px' }}>
                  <input
                    type="file"
                    onChange={handleImageSelect}
                    accept="image/*"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    id="image-upload"
                  />
                  
                  {/* Different buttons based on modal type */}
                  {modalType === 'camera' ? (
                    <button
                      type="button"
                      onClick={handleCameraCapture}
                      style={{
                        ...combinedStyles.buttonStyle,
                        backgroundColor: '#f4066b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        borderRadius: '12px',
                        padding: '12px 20px',
                        fontSize: '16px'
                      }}
                    >
                      📷 צלם תמונה
                    </button>
                  ) : modalType === 'gallery' ? (
                    <button
                      type="button"
                      onClick={handleGalleryUpload}
                      style={{
                        ...combinedStyles.buttonStyle,
                        backgroundColor: '#f4066b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        borderRadius: '12px',
                        padding: '12px 20px',
                        fontSize: '16px'
                      }}
                    >
                      🖼️ בחר מהגלריה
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
                      📷 בחר תמונה
                    </label>
                  )}
                  
                  <span style={{ 
                    marginRight: '15px', 
                    fontSize: '13px', 
                    color: '#666',
                    display: 'block',
                    marginTop: '8px',
                    textAlign: 'right'
                  }}>
                    ללא הגבלת גודל – נטען לאחסון ענן
                  </span>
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
              justifyContent: 'flex-start', 
              gap: '12px',
              marginTop: '10px'
            }}>
              <button 
                type="submit" 
                disabled={
                  isSending || (
                    modalType === 'text'
                      ? (activeTab === 'message' ? !newMessage.trim() : !(selectedImage || imagePreview))
                      : !(selectedImage || imagePreview)
                  )
                }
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
                  opacity: (
                    isSending || (
                      modalType === 'text'
                        ? (activeTab === 'message' ? !newMessage.trim() : !(selectedImage || imagePreview))
                        : !(selectedImage || imagePreview)
                    )
                  ) ? 0.6 : 1
                }}
              >
                {isSending ? 'שולח...' : 'שלח'}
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