/**
 * Image Carousel component for displaying images posted to the live feed.
 * Features an automatic slideshow with play/pause controls, image counter,
 * and captions showing the poster's name and timestamp.
 * Optimized with Page Visibility API and debounced updates.
 */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ImageCarouselProps } from '../../../types';
import styles from './ImageCarousel.module.css';

const ImageCarousel = ({ 
  imagePosts, 
  formatPostTime, 
  eventStyles, 
  themeStyles, 
  isChatHidden, 
  imageTransitionSpeed = 2000,
  showCaptionOverlay = false,
  showLikeCount = false,
  isFullWidth = false
}: ImageCarouselProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isSlideShowPaused, setIsSlideShowPaused] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  
  // Refs to avoid effect restarts
  const visiblePostsRef = useRef<any[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Memoize visible posts to avoid recalculating filter on every render
  const visibleImagePosts = useMemo(() => {
    return imagePosts.filter(post => post.status === 'approved');
  }, [imagePosts]);

  // Update ref whenever visible posts change
  useEffect(() => {
    visiblePostsRef.current = visibleImagePosts;
  }, [visibleImagePosts]);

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

  // Validate and adjust index when visible posts change
  useEffect(() => {
    setCurrentImageIndex(prevIndex => {
      const postsLength = visibleImagePosts.length;
      if (postsLength === 0) return 0;
      
      // If current index is out of bounds (array shrunk), adjust to last valid index
      if (prevIndex >= postsLength) {
        return postsLength - 1;
      }
      
      // Otherwise keep current index - don't reset when new images are added
      return prevIndex;
    });
  }, [visibleImagePosts.length]);

  // Set up slideshow for images (paused when tab is hidden or manually paused)
  useEffect(() => {
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Don't set up slideshow if no images, if paused, or if tab is hidden
    if (visibleImagePosts.length === 0 || isSlideShowPaused || !isTabVisible) return;
    
    // Use setInterval for consistent timing - restarts on pause/speed/visibility/posts changes
    intervalRef.current = setInterval(() => {
      setCurrentImageIndex(prevIndex => {
        const postsLength = visiblePostsRef.current.length;
        if (postsLength === 0) return 0;
        if (postsLength === 1) return 0; // Only one image, stay on it
        
        // Move to next image, loop back to start after last image
        const nextIndex = (prevIndex + 1) % postsLength;
        return nextIndex;
      });
    }, imageTransitionSpeed);
    
    // Cleanup on unmount or when dependencies change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isSlideShowPaused, imageTransitionSpeed, isTabVisible, visibleImagePosts.length]);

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
    <div className={`${styles.carouselContainer} ${(isChatHidden || isFullWidth) ? styles.fullWidth : ''}`}>
      <div className={styles.imageContainer}>
        {currentImage && (
          <>
            <img
              src={currentImage.imageUrl}
              alt={`Photo by ${currentImage.guestName}`}
              className={styles.carouselImage}
              loading="lazy"
            />
            {showLikeCount && (
              <div className={styles.likeBadge}>
                <span className={styles.likeIcon}>❤️</span>
                <span className={styles.likeCount}>{currentImage.likesCount ?? 0}</span>
              </div>
            )}
          </>
        )}
        {currentImage && showCaptionOverlay && (
          <div className={styles.captionOverlay}>
            <div className={styles.captionMeta}>
              <span className={styles.guestName}>{currentImage.guestName}</span>
              {currentImage.createdAt && (
                <span className={styles.captionTimestamp}>
                  {formatPostTime(currentImage.createdAt)}
                </span>
              )}
            </div>
            {currentImage.content && (
              <p className={styles.captionText}>{currentImage.content}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageCarousel;

