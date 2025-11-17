/**
 * Floating Action Button component displayed on the live feed page.
 * On mobile: positioned at top-right, camera expands downward, gallery expands left.
 * On desktop: positioned at bottom-center, expands upward.
 */
import React, { useState, useEffect } from 'react';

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
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  const handleOptionClick = (action: () => void) => {
    action();
    setIsExpanded(false);
  };

  // Determine if gallery should be shown (when galleryUploadDisabled is false)
  const showGallery = galleryUploadDisabled === false;

  // Main button style - different positioning for mobile vs desktop
  const mainButtonStyle: React.CSSProperties = {
    position: 'fixed',
    ...(isMobile
      ? {
          top: '20px',
          right: '16px',
          bottom: 'auto',
          left: 'auto',
          transform: 'none',
        }
      : {
          bottom: '40px',
          left: '50%',
          top: 'auto',
          right: 'auto',
          transform: 'translateX(-50%)',
        }),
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
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
    WebkitTouchCallout: 'none',
    userSelect: 'none'
  };

  // Option button base style
  const optionButtonStyle: React.CSSProperties = {
    position: 'fixed',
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
    opacity: isExpanded ? 1 : 0,
    visibility: isExpanded ? 'visible' : 'hidden',
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
    WebkitTouchCallout: 'none',
    userSelect: 'none',
  };

  // Camera button style - different positioning for mobile vs desktop
  const cameraButtonStyle: React.CSSProperties = {
    ...optionButtonStyle,
    ...(isMobile
      ? {
          // Mobile: expand downward from top-right button
          top: '80px',
          right: '20px',
          bottom: 'auto',
          left: 'auto',
          // Animate from top (main button position) downward with scale
          transform: isExpanded 
            ? 'translateY(0) scale(1)' 
            : 'translateY(-60px) scale(0.5)',
          transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), visibility 0.3s',
        }
      : {
          // Desktop: expand upward from bottom-center button
          bottom: isExpanded ? '110px' : '30px',
          left: isExpanded ? (showGallery ? 'calc(50% - 40px)' : '50%') : '50%',
          top: 'auto',
          right: 'auto',
          transform: 'translateX(-50%)',
          transition: 'all 0.3s ease',
        }),
  };

  // Gallery button style - different positioning for mobile vs desktop
  const galleryButtonStyle: React.CSSProperties = {
    ...optionButtonStyle,
    ...(isMobile
      ? {
          // Mobile: expand to the left of the button
          top: '20px',
          right: '80px',
          bottom: 'auto',
          left: 'auto',
          // Animate from right (main button position) to left with scale
          transform: isExpanded 
            ? 'translateX(0) scale(1)' 
            : 'translateX(60px) scale(0.5)',
          transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), visibility 0.3s',
        }
      : {
          // Desktop: expand to the right, above main button
          bottom: isExpanded ? '110px' : '30px',
          left: isExpanded ? 'calc(50% + 40px)' : '50%',
          top: 'auto',
          right: 'auto',
          transform: 'translateX(-50%)',
          transition: 'all 0.3s ease',
        }),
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
          <img src="/assets/icons/live-feed/gallery.svg" alt="Gallery" />
        </button>
      )}

      {/* Camera Capture Button */}
      <button
        style={cameraButtonStyle}
        onClick={() => handleOptionClick(onCameraCapture)}
        aria-label="Take photo with camera"
        title="Take photo with camera"
      >
        <img src="/assets/icons/live-feed/camera.svg" alt="Camera" />
        
      </button>

      {/* Main Toggle Button */}
      <button
        onClick={toggleExpanded}
        style={mainButtonStyle}
        aria-label={isExpanded ? "Close menu" : "Open menu"}
      >
        <img 
          src="/assets/icons/live-feed/livechat_add_photo2.svg" 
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

