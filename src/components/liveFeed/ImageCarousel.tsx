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
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    width: '70%',
    backgroundColor: '#000',
    display: imagePosts.length > 0 ? 'flex' : 'none',
    flexDirection: 'column',
    padding: '0',
    margin: 0,
    border: 'none',
    borderRadius: 0,
    zIndex: 10,
    ...(themeStyles.carouselContainerStyle || {})
  };

  const carouselImageContainerStyle: React.CSSProperties = {
    position: 'relative',
    flex: 1,
    width: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#000',
    margin: 0,
    padding: 0,
    ...(themeStyles.carouselImageContainerStyle || {})
  };

  const carouselImageStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'center'
  };

  const carouselButtonsStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: '20px',
    left: '0',
    right: '0',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '15px',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    backdropFilter: 'blur(10px)',
    zIndex: 11
  };

  const playPauseButtonStyle: React.CSSProperties = {
    padding: '8px 20px',
    backgroundColor: '#FF066C',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontSize: '16px',
    display: imagePosts.length > 1 ? 'block' : 'none',
    margin: '0 10px',
    fontWeight: 'bold'
  };

  const carouselInfoStyle: React.CSSProperties = {
    textAlign: 'center',
    fontSize: '14px',
    color: 'white',
    margin: '0 15px',
    fontWeight: 'bold'
  };

  const carouselCaptionStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: '80px',
    left: '0',
    right: '0',
    padding: '20px',
    background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 70%, transparent 100%)',
    color: 'white',
    textAlign: 'right',
    direction: 'rtl'
  };

  return (
    <div style={carouselContainerStyle}>
      <div style={carouselImageContainerStyle}>
        <img
          src={currentImage?.imageData}
          alt={`Photo by ${currentImage?.guestName}`}
          style={carouselImageStyle}
        />
      </div>

      <div style={carouselCaptionStyle}>
        <div style={{ 
          fontWeight: 'bold',
          fontSize: '1.1rem',
          marginBottom: '4px'
        }}>
          {currentImage?.guestName}
          <span style={{ 
            fontWeight: 'normal', 
            fontSize: '0.9rem', 
            opacity: 0.8, 
            marginRight: '10px'
          }}>
            {formatPostTime(currentImage?.createdAt)}
          </span>
        </div>
        {currentImage?.content && (
          <div style={{ 
            marginTop: '8px',
            opacity: 0.9,
            fontSize: '1rem'
          }}>
            {currentImage.content}
          </div>
        )}
      </div>

      <div style={carouselButtonsStyle}>
        <div style={carouselInfoStyle}>
          {currentImageIndex + 1} מתוך {imagePosts.length}
        </div>
        {imagePosts.length > 1 && (
          <button 
            onClick={toggleSlideshow} 
            style={playPauseButtonStyle}
          >
            {isSlideShowPaused ? 'המשך' : 'עצור'}
          </button>
        )}
      </div>
    </div>
  );
};

export default ImageCarousel; 