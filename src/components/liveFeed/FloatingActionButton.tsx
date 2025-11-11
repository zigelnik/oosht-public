/**
 * Floating Action Button component displayed on the live feed page.
 * An expandable circular button fixed at the bottom-center of the screen 
 * that shows gallery and camera options when clicked.
 */
import React, { useState } from 'react';

interface FloatingActionButtonProps {
  onGalleryUpload: () => void;
  onCameraCapture: () => void;
  primaryColor?: string;
  galleryUploadDisabled?: boolean; // When true, hide gallery button (default: true)
}

const FloatingActionButton = ({ 
  onGalleryUpload, 
  onCameraCapture, 
  primaryColor = '#f4066b',
  galleryUploadDisabled = true // Default to true (gallery disabled by default)
}: FloatingActionButtonProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  const handleOptionClick = (action: () => void) => {
    action();
    setIsExpanded(false);
  };

  // Determine if gallery should be shown (when galleryUploadDisabled is false)
  const showGallery = galleryUploadDisabled === false;

  // Main button style
  const mainButtonStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '40px',
    left: '50%',
    width: '60px',
    height: '60px',
    backgroundColor: 'transparent',
    color: 'white',
    border: 'none',
    cursor: 'pointer',
    boxShadow: 'none',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.3s ease',
    transform: 'translateX(-50%)',
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
    WebkitTouchCallout: 'none',
    userSelect: 'none'
  };

  // Option button base style
  const optionButtonStyle: React.CSSProperties = {
    position: 'fixed',
    left: '50%',
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    backgroundColor: 'white',
    color: primaryColor,
    border: `2px solid ${primaryColor}`,
    fontSize: '20px',
    cursor: 'pointer',
    boxShadow: '0 2px 15px rgba(0, 0, 0, 0.2)',
    zIndex: 999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.3s ease',
    opacity: isExpanded ? 1 : 0,
    visibility: isExpanded ? 'visible' : 'hidden',
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
    WebkitTouchCallout: 'none',
    userSelect: 'none'
  };

  // Camera button style (positioned to the left, above main button, or centered if gallery is disabled)
  const cameraButtonStyle: React.CSSProperties = {
    ...optionButtonStyle,
    bottom: isExpanded ? '110px' : '30px',
    left: isExpanded ? (showGallery ? 'calc(50% - 40px)' : '50%') : '50%',
    transform: 'translateX(-50%)'
  };

  // Gallery button style (positioned to the right, above main button)
  const galleryButtonStyle: React.CSSProperties = {
    ...optionButtonStyle,
    bottom: isExpanded ? '110px' : '30px',
    left: isExpanded ? 'calc(50% + 40px)' : '50%',
    transform: 'translateX(-50%)'
  };

  return (
    <>
      {/* Gallery Upload Button - Only render when gallery upload is enabled */}
      {showGallery && (
        <button
          style={galleryButtonStyle}
          onClick={() => handleOptionClick(onGalleryUpload)}
          aria-label="Upload from gallery"
          title="Upload from gallery"
        >
          <img src="/assets/gallery.svg" alt="Gallery" />
        </button>
      )}

      {/* Camera Capture Button */}
      <button
        style={cameraButtonStyle}
        onClick={() => handleOptionClick(onCameraCapture)}
        aria-label="Take photo with camera"
        title="Take photo with camera"
      >
        <img src="/assets/camera.svg" alt="Camera" />
        
      </button>

      {/* Main Toggle Button */}
      <button
        onClick={toggleExpanded}
        style={mainButtonStyle}
        aria-label={isExpanded ? "Close menu" : "Open menu"}
      >
        <img 
          src="/assets/livechat_add_photo2.svg" 
          alt="Add" 
          style={{ 
            marginBottom: '11px',
            marginLeft: '2px',
            width: '100%', 
            height: '100%',
            transition: 'transform 0.3s ease',
            transform: isExpanded ? 'rotate(45deg)' : 'rotate(0deg)'
          }} 
        />
      </button>

      {/* Backdrop to close menu when clicking outside */}
      {isExpanded && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 998,
            backgroundColor: 'transparent'
          }}
          onClick={() => setIsExpanded(false)}
        />
      )}
    </>
  );
};

export default FloatingActionButton; 