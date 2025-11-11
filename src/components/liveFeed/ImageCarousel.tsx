/**
 * Image Carousel component for displaying images posted to the live feed.
 * Features an automatic slideshow with play/pause controls, image counter,
 * and captions showing the poster's name and timestamp.
 * Optimized with Page Visibility API and debounced updates.
 */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ImageCarouselProps } from './types';
import styles from './ImageCarousel.module.css';

const ImageCarousel = ({ imagePosts, formatPostTime, eventStyles, themeStyles, isChatHidden, imageTransitionSpeed = 2000 }: ImageCarouselProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isSlideShowPaused, setIsSlideShowPaused] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Memoize visible posts to avoid recalculating filter on every render
  const visibleImagePosts = useMemo(() => {
    return imagePosts.filter(post => post.status === 'approved');
  }, [imagePosts]);

  // Memoize current image calculation
  const currentImage = useMemo(() => {
    return visibleImagePosts.length > 0 ? visibleImagePosts[currentImageIndex] : null;
  }, [visibleImagePosts, currentImageIndex]);

  // Page Visibility API - pause slideshow when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = !document.hidden;
      setIsTabVisible(isVisible);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    setIsTabVisible(!document.hidden);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Reset index when visible posts change (debounced to prevent rapid updates)
  useEffect(() => {
    // Clear any pending debounced update
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Debounce the index update
    debounceTimerRef.current = setTimeout(() => {
      setCurrentImageIndex(prevIndex => {
        if (visibleImagePosts.length > 0 && prevIndex >= visibleImagePosts.length) {
          return 0;
        }
        return prevIndex;
      });
    }, 100); // 100ms debounce

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [visibleImagePosts.length]);

  // Set up slideshow for images (paused when tab is hidden or manually paused)
  useEffect(() => {
    // Don't set up slideshow if no images, if paused, or if tab is hidden
    if (visibleImagePosts.length === 0 || isSlideShowPaused || !isTabVisible) return;
    
    // Use requestAnimationFrame for smoother transitions
    let animationFrameId: number;
    let lastUpdateTime = Date.now();

    const updateSlide = () => {
      const now = Date.now();
      if (now - lastUpdateTime >= imageTransitionSpeed) {
        setCurrentImageIndex(prevIndex => (prevIndex + 1) % visibleImagePosts.length);
        lastUpdateTime = now;
      }
      animationFrameId = requestAnimationFrame(updateSlide);
    };

    animationFrameId = requestAnimationFrame(updateSlide);
    
    // Cleanup on unmount or when dependencies change
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [visibleImagePosts.length, isSlideShowPaused, imageTransitionSpeed, isTabVisible]);

  // Toggle slideshow play/pause
  const toggleSlideshow = () => {
    setIsSlideShowPaused(!isSlideShowPaused);
  };

  if (visibleImagePosts.length === 0) {
    return (
      <div className={`${styles.carouselContainer} ${isChatHidden ? styles.fullWidth : ''}`}>
        <div className={styles.noImages}>
          !אין תמונות עדיין. היה הראשון להעלות
        </div>
      </div>
    );
  }

  // Styles
  const carouselContainerStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    width: '70%',
    backgroundColor: '#000',
    display: visibleImagePosts.length > 0 ? 'flex' : 'none',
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
      display: visibleImagePosts.length > 1 ? 'block' : 'none',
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
    <div className={`${styles.carouselContainer} ${isChatHidden ? styles.fullWidth : ''}`}>
      <div className={styles.imageContainer}>
        {currentImage && (
          <img
            src={currentImage.imageUrl}
            alt={`Photo by ${currentImage.guestName}`}
            className={styles.carouselImage}
            loading="lazy"
          />
        )}
      </div>
    </div>
  );
};

export default ImageCarousel; 