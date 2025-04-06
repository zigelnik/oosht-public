/**
 * Post Creation Modal component that allows users to create new posts.
 * Features a tabbed interface for text messages and image uploads,
 * with image preview, validation, and dynamic styling based on event theme.
 */
import React, { useState } from 'react';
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
  MAX_IMAGE_SIZE
}: PostCreationModalProps) => {
  const [activeTab, setActiveTab] = useState<'message' | 'photo'>('message');

  if (!isOpen) return null;

  // Switch tabs in modal
  const switchTab = (tab: 'message' | 'photo') => {
    setActiveTab(tab);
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
    zIndex: 1000
  };

  // Modal content style
  const modalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    borderRadius: '8px',
    padding: '20px',
    width: '90%',
    maxWidth: '500px',
    position: 'relative'
  };

  // Tab styles
  const tabsStyle: React.CSSProperties = {
    display: 'flex',
    borderBottom: '1px solid #ddd',
    marginBottom: '15px'
  };

  const tabStyle: React.CSSProperties = {
    padding: '10px 15px',
    cursor: 'pointer',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    fontSize: '16px',
    color: '#666',
    flex: 1,
    textAlign: 'center'
  };

  const activeTabStyle: React.CSSProperties = {
    ...tabStyle,
    borderBottom: `2px solid ${combinedStyles.buttonStyle.backgroundColor}`,
    color: combinedStyles.buttonStyle.backgroundColor,
    fontWeight: 'bold'
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={modalContentStyle} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 style={{ margin: 0 }}>Create a new post</h3>
          <button 
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <div>
          <p style={{ margin: '0 0 10px', fontWeight: 'bold' }}>Posting as: {guestName}</p>
          
          <div style={tabsStyle}>
            <button 
              style={activeTab === 'message' ? activeTabStyle : tabStyle}
              onClick={() => switchTab('message')}
            >
              Text Message
            </button>
            <button 
              style={activeTab === 'photo' ? activeTabStyle : tabStyle}
              onClick={() => switchTab('photo')}
            >
              Upload Image
            </button>
          </div>
          
          <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Text tab */}
            {activeTab === 'message' && (
              <textarea
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                style={{
                  ...combinedStyles.inputStyle,
                  height: '100px',
                  marginBottom: '15px',
                  resize: 'vertical'
                }}
                placeholder="Type your message here..."
              />
            )}
            
            {/* Image tab */}
            {activeTab === 'photo' && (
              <div style={{ marginBottom: '15px' }}>
                <div style={{ marginBottom: '10px' }}>
                  <input
                    type="file"
                    onChange={handleImageSelect}
                    accept="image/*"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    id="image-upload"
                  />
                  <label 
                    htmlFor="image-upload" 
                    style={{
                      ...combinedStyles.buttonStyle,
                      display: 'inline-block',
                      cursor: 'pointer'
                    }}
                  >
                    Select Image
                  </label>
                  <span style={{ marginLeft: '10px', fontSize: '14px', color: '#666' }}>
                    Max size: {MAX_IMAGE_SIZE / 1024}KB
                  </span>
                </div>
                
                {imagePreview && (
                  <div style={{ marginTop: '10px', position: 'relative' }}>
                    <img 
                      src={imagePreview} 
                      alt="Preview" 
                      style={{ maxWidth: '100%', maxHeight: '200px', display: 'block' }} 
                    />
                    <button
                      type="button"
                      onClick={clearSelectedImage}
                      style={{
                        position: 'absolute',
                        top: '5px',
                        right: '5px',
                        backgroundColor: 'rgba(0,0,0,0.6)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '50%',
                        width: '30px',
                        height: '30px',
                        cursor: 'pointer',
                        fontSize: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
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
              <div style={{ color: 'red', marginBottom: '15px' }}>
                {moderationError || imageError}
              </div>
            )}
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  backgroundColor: '#f5f5f5',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isSending || (activeTab === 'message' && !newMessage.trim()) || (activeTab === 'photo' && !selectedImage)}
                style={{
                  ...combinedStyles.buttonStyle,
                  opacity: isSending || (activeTab === 'message' && !newMessage.trim()) || (activeTab === 'photo' && !selectedImage) ? 0.7 : 1
                }}
              >
                {isSending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PostCreationModal; 