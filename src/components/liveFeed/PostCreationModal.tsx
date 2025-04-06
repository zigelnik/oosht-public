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
  eventStyles,
  combinedStyles,
  MAX_IMAGE_SIZE
}: PostCreationModalProps) => {
  const [activeTab, setActiveTab] = useState<'text' | 'image'>('text');

  // Switch tabs in modal
  const switchTab = (tab: 'text' | 'image') => {
    setActiveTab(tab);
  };

  // Styles
  const modalOverlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: isOpen ? 'flex' : 'none',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1001
  };

  const modalStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '20px',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '90vh',
    overflow: 'auto',
    position: 'relative'
  };

  const modalHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  };

  const closeButtonStyle: React.CSSProperties = {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#666'
  };

  const tabsStyle: React.CSSProperties = {
    display: 'flex',
    borderBottom: '1px solid #ddd',
    marginBottom: '20px'
  };

  const tabStyle: React.CSSProperties = {
    padding: '10px 20px',
    cursor: 'pointer',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    fontSize: '16px'
  };

  const activeTabStyle: React.CSSProperties = {
    ...tabStyle,
    borderBottomColor: eventStyles?.buttonStyle?.backgroundColor || '#4CAF50',
    fontWeight: 'bold'
  };

  const imagePreviewStyle: React.CSSProperties = {
    marginTop: '10px',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    backgroundColor: '#f9f9f9'
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ margin: 0 }}>Create Post</h3>
          <button style={closeButtonStyle} onClick={onClose}>×</button>
        </div>
        
        {/* Tabs */}
        <div style={tabsStyle}>
          <button 
            style={activeTab === 'text' ? activeTabStyle : tabStyle}
            onClick={() => switchTab('text')}
          >
            Text Message
          </button>
          <button 
            style={activeTab === 'image' ? activeTabStyle : tabStyle}
            onClick={() => switchTab('image')}
          >
            Upload Image
          </button>
        </div>
        
        {/* Tab content */}
        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Text tab */}
          {activeTab === 'text' && (
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              style={{ 
                ...combinedStyles.inputStyle,
                minHeight: '120px',
                resize: 'vertical',
                marginBottom: '15px'
              }}
              placeholder="Write your message here..."
              required
            />
          )}
          
          {/* Image tab */}
          {activeTab === 'image' && (
            <div style={{ marginBottom: '15px' }}>
              <div style={{ marginBottom: '10px' }}>
                <input
                  id="modal-image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  ref={fileInputRef}
                  style={{ width: '100%' }}
                />
                <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                  Maximum image size: {MAX_IMAGE_SIZE / 1024}KB
                </div>
              </div>
              
              {imagePreview && (
                <div style={imagePreviewStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <p style={{ margin: 0, fontWeight: 'bold' }}>Image Preview:</p>
                    <button
                      type="button"
                      onClick={clearSelectedImage}
                      style={{
                        padding: '5px 10px',
                        backgroundColor: '#f44336',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      Clear
                    </button>
                  </div>
                  <img 
                    src={imagePreview} 
                    alt="Selected preview" 
                    style={{ 
                      maxWidth: '100%', 
                      maxHeight: '200px',
                      borderRadius: '4px'
                    }} 
                  />
                </div>
              )}
              
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                style={{ 
                  ...combinedStyles.inputStyle,
                  minHeight: '60px',
                  resize: 'vertical',
                  marginTop: '15px'
                }}
                placeholder="Add a caption (optional)"
              />
            </div>
          )}
          
          {imageError && (
            <div style={{ color: 'red', fontSize: '14px', marginBottom: '10px' }}>
              {imageError}
            </div>
          )}
          
          {moderationError && (
            <div style={{ color: 'red', marginBottom: '10px' }}>
              {moderationError}
            </div>
          )}
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>Posting as: <strong>{guestName}</strong></div>
            <button 
              type="submit" 
              disabled={isSending || (activeTab === 'text' && !newMessage.trim()) || (activeTab === 'image' && !selectedImage)}
              style={{
                ...combinedStyles.buttonStyle,
                opacity: isSending || (activeTab === 'text' && !newMessage.trim()) || (activeTab === 'image' && !selectedImage) ? 0.7 : 1
              }}
            >
              {isSending ? 'Sending...' : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostCreationModal; 