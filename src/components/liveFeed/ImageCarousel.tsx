/**
 * Image Carousel component for displaying images posted to the live feed.
 * Features an automatic slideshow with play/pause controls, image counter,
 * and captions showing the poster's name and timestamp.
 */
import React, { useState, useEffect } from 'react';
import { ImageCarouselProps } from './types';
import type { CSSProperties } from 'react';

const ImageCarousel = ({ imagePosts, formatPostTime, eventStyles, themeStyles }: ImageCarouselProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isSlideShowPaused, setIsSlideShowPaused] = useState(false);

  // Set up slideshow for images
  useEffect(() => {
    // Don't set up slideshow if no images or if paused
    if (imagePosts.length === 0 || isSlideShowPaused) return;
    
    // Create interval to advance images every 2 seconds
    const slideshowInterval = setInterval(() => {
      setCurrentImageIndex(prevIndex => (prevIndex + 1) % imagePosts.length);
    }, 2000);
    
    // Cleanup interval on unmount or when dependencies change
    return () => clearInterval(slideshowInterval);
  }, [imagePosts.length, isSlideShowPaused]);

  // Toggle slideshow play/pause
  const toggleSlideshow = () => {
    setIsSlideShowPaused(!isSlideShowPaused);
  };

  if (imagePosts.length === 0) {
    return null;
  }

  const currentImage = imagePosts[currentImageIndex];

  // Styles
  const carouselContainerStyle: React.CSSProperties = {
    marginBottom: '20px',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '15px',
    backgroundColor: '#fff',
    display: imagePosts.length > 0 ? 'block' : 'none',
    ...(themeStyles.carouselContainerStyle || {})
  };

  const carouselImageContainerStyle: React.CSSProperties = {
    position: 'relative',
    height: '300px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
    borderRadius: '4px',
    marginBottom: '10px',
    ...(themeStyles.carouselImageContainerStyle || {})
  };

  const carouselImageStyle: React.CSSProperties = {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'contain'
  };

  const carouselButtonsStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '0 10px'
  };

  const playPauseButtonStyle: React.CSSProperties = {
    padding: '5px 15px',
    backgroundColor: eventStyles?.buttonStyle?.backgroundColor || '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px',
    display: imagePosts.length > 1 ? 'block' : 'none',
    margin: '0 10px'
  };

  const carouselInfoStyle: React.CSSProperties = {
    textAlign: 'center',
    fontSize: '14px',
    color: '#666'
  };

  const carouselCaptionStyle: React.CSSProperties = {
    padding: '10px',
    borderTop: '1px solid #eee',
    marginTop: '10px'
  };

  return (
    <div style={carouselContainerStyle}>
      <h3 style={{ margin: '0 0 10px 0' }}>Event Photos</h3>
      <div style={carouselImageContainerStyle}>
        <img
          src={currentImage?.imageData}
          alt={`Photo by ${currentImage?.guestName}`}
          style={carouselImageStyle}
        />
      </div>

      <div style={carouselButtonsStyle}>
        <div style={carouselInfoStyle}>
          {currentImageIndex + 1} of {imagePosts.length}
        </div>
        {imagePosts.length > 1 && (
          <button 
            onClick={toggleSlideshow} 
            style={playPauseButtonStyle}
          >
            {isSlideShowPaused ? 'Play' : 'Pause'}
          </button>
        )}
      </div>

      <div style={carouselCaptionStyle}>
        <div style={{ fontWeight: 'bold' }}>
          {currentImage?.guestName}
          <span style={{ fontWeight: 'normal', fontSize: '12px', color: '#666', marginLeft: '10px' }}>
            {formatPostTime(currentImage?.createdAt)}
          </span>
        </div>
        {currentImage?.content && (
          <div style={{ marginTop: '5px' }}>{currentImage.content}</div>
        )}
      </div>
    </div>
  );
};

export default ImageCarousel; 