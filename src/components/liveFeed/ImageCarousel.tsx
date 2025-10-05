/**
 * Image Carousel component for displaying images posted to the live feed.
 * Features an automatic slideshow with play/pause controls, image counter,
 * and captions showing the poster's name and timestamp.
 */
import React, { useState, useEffect } from 'react';
import { ImageCarouselProps } from './types';
import styles from './ImageCarousel.module.css';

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
    return (
      <div className={styles.carouselContainer}>
        <div className={styles.noImages}>
          !אין תמונות עדיין. היה הראשון להעלות
        </div>
      </div>
    );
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
    <div className={styles.carouselContainer}>
      <div className={styles.imageContainer}>
        <img
          src={currentImage?.cfImageId ? `https://imagedelivery.net/${process.env.NEXT_PUBLIC_CF_IMAGES_ACCOUNT_HASH}/${currentImage.cfImageId}/${process.env.NEXT_PUBLIC_CF_IMAGES_DEFAULT_VARIANT || 'public'}` : undefined}
          alt={`Photo by ${currentImage?.guestName}`}
          className={styles.carouselImage}
        />

      </div>
    </div>
  );
};

export default ImageCarousel; 