/**
 * Floating Action Button component displayed on the live feed page.
 * An expandable circular button fixed at the bottom-center of the screen 
 * that shows gallery and camera options when clicked.
 */
import React, { useState } from 'react';

interface FloatingActionButtonProps {
  onTextMessage: () => void;
  onGalleryUpload: () => void;
  onCameraCapture: () => void;
  primaryColor?: string;
}

const FloatingActionButton = ({ 
  onTextMessage, 
  onGalleryUpload, 
  onCameraCapture, 
  primaryColor = '#f4066b' 
}: FloatingActionButtonProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  const handleOptionClick = (action: () => void) => {
    action();
    setIsExpanded(false);
  };

  // Main button style
  const mainButtonStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '30px',
    left: '50%',
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: primaryColor,
    color: 'white',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    boxShadow: '0 4px 20px rgba(244, 6, 107, 0.4)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.3s ease',
    transform: `translateX(-50%) ${isExpanded ? 'rotate(45deg)' : 'rotate(0deg)'}`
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
    visibility: isExpanded ? 'visible' : 'hidden'
  };

  // Gallery button style (positioned above main button)
  const galleryButtonStyle: React.CSSProperties = {
    ...optionButtonStyle,
    bottom: isExpanded ? '110px' : '50px',
    transform: 'translateX(-50%)'
  };

  // Camera button style (positioned above gallery button)
  const cameraButtonStyle: React.CSSProperties = {
    ...optionButtonStyle,
    bottom: isExpanded ? '170px' : '50px',
    transform: 'translateX(-50%)'
  };

  // Text message button style (positioned above camera button)
  const textButtonStyle: React.CSSProperties = {
    ...optionButtonStyle,
    bottom: isExpanded ? '230px' : '50px',
    transform: 'translateX(-50%)'
  };

  return (
    <>
      {/* Text Message Button */}
      <button
        style={textButtonStyle}
        onClick={() => handleOptionClick(onTextMessage)}
        aria-label="Send text message"
        title="Send text message"
      >
        💬
      </button>

      {/* Gallery Upload Button */}
      <button
        style={galleryButtonStyle}
        onClick={() => handleOptionClick(onGalleryUpload)}
        aria-label="Upload from gallery"
        title="Upload from gallery"
      >
        <img src="/assets/gallery.svg" alt="Gallery" />
      </button>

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
        +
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