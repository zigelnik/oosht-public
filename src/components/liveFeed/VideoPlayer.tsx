/**
 * Video Player component for fullscreen video playback.
 * Displays video overlay with controls and handles video end event.
 */
import React, { useEffect, useRef } from 'react';
import styles from './VideoPlayer.module.css';

interface VideoPlayerProps {
  videoUrl: string;
  onVideoEnd: () => void;
  onPause?: () => void;
  isPlaying: boolean;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  videoUrl, 
  onVideoEnd, 
  onPause,
  isPlaying 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleEnded = () => {
      onVideoEnd();
    };

    const handlePause = () => {
      if (onPause && !video.ended) {
        onPause();
      }
    };

    video.addEventListener('ended', handleEnded);
    video.addEventListener('pause', handlePause);

    // Auto-play when isPlaying becomes true
    if (isPlaying) {
      video.play().catch(err => {
        console.error('Auto-play failed:', err);
      });
    }

    return () => {
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('pause', handlePause);
    };
  }, [onVideoEnd, onPause, isPlaying]);

  const handlePauseClick = () => {
    const video = videoRef.current;
    if (video && !video.paused) {
      video.pause();
    }
  };

  return (
    <div className={styles.videoOverlay}>
      <div className={styles.videoContainer}>
        <video
          ref={videoRef}
          src={videoUrl}
          className={styles.video}
          controls
          playsInline
        />
        
        {/* Pause button overlay */}
        {onPause && (
          <button 
            className={styles.pauseButton}
            onClick={handlePauseClick}
            aria-label="Pause video"
          >
            ⏸
          </button>
        )}
      </div>
    </div>
  );
};

export default VideoPlayer;

