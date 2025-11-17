/**
 * Video Player component for fullscreen video playback.
 * Displays video overlay with controls and handles video end event.
 */
import React, { useEffect, useRef } from 'react';
import styles from './VideoPlayer.module.css';
import VideoReadyState from './VideoReadyState';

interface VideoPlayerProps {
  videoUrl: string;
  onVideoEnd: () => void;
  onPause?: () => void;
  onPlay?: () => void;
  isPlaying: boolean;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({
  videoUrl,
  onVideoEnd,
  onPause,
  onPlay,
  isPlaying
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isSeekingRef = useRef(false);
  const wasPlayingBeforeSeekRef = useRef(false);
  const seekSettlingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const clearPauseTimeout = () => {
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
        pauseTimeoutRef.current = null;
      }
    };

    const handleEnded = () => {
      clearPauseTimeout();
      onVideoEnd();
    };

    const handlePause = () => {
      clearPauseTimeout();

      pauseTimeoutRef.current = setTimeout(() => {
        if (!video.paused) {
          return;
        }
        if (video.ended || video.seeking || isSeekingRef.current) {
          return;
        }
        if (onPause) {
          onPause();
        }
      }, 250);
    };

    const handlePlay = () => {
      clearPauseTimeout();
      
      // Call onPlay callback if video was manually resumed
      if (onPlay && !isSeekingRef.current) {
        onPlay();
      }
    };

    const handleSeeking = () => {
      isSeekingRef.current = true;
      wasPlayingBeforeSeekRef.current = !video.paused;
      clearPauseTimeout();

      if (seekSettlingTimeoutRef.current) {
        clearTimeout(seekSettlingTimeoutRef.current);
        seekSettlingTimeoutRef.current = null;
      }
    };

    const handleSeeked = () => {
      if (seekSettlingTimeoutRef.current) {
        clearTimeout(seekSettlingTimeoutRef.current);
      }

      seekSettlingTimeoutRef.current = setTimeout(() => {
        isSeekingRef.current = false;
        const shouldResume = wasPlayingBeforeSeekRef.current;
        wasPlayingBeforeSeekRef.current = false;

        if (shouldResume && video.paused && !video.ended) {
          video.play().catch(err => {
            console.error('Resume after seek failed:', err);
          });
        }
      }, 150);
    };

    video.addEventListener('ended', handleEnded);
    video.addEventListener('pause', handlePause);
    video.addEventListener('play', handlePlay);
    video.addEventListener('seeking', handleSeeking);
    video.addEventListener('seeked', handleSeeked);

    return () => {
      clearPauseTimeout();
      if (seekSettlingTimeoutRef.current) {
        clearTimeout(seekSettlingTimeoutRef.current);
        seekSettlingTimeoutRef.current = null;
      }

      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('seeking', handleSeeking);
      video.removeEventListener('seeked', handleSeeked);
    };
  }, [onVideoEnd, onPause, onPlay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying && video.paused && !isSeekingRef.current && !video.seeking && !video.ended) {
      video.play().catch(err => {
        console.error('Auto-play failed:', err);
      });
    }
  }, [isPlaying]);

  const handlePlayPauseClick = () => {
    const video = videoRef.current;
    if (video) {
      if (video.paused) {
        video.play().catch(err => {
          console.error('Play failed:', err);
        });
      } else {
        video.pause();
      }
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
          controlsList="nodownload"
          playsInline
          preload="auto"
        />

        {onPause && (
          <button
            className={styles.pauseButton}
            onClick={handlePlayPauseClick}
            aria-label={isPlaying ? "Pause video" : "Play video"}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
        )}
      </div>
    </div>
  );
};

export default VideoPlayer;

