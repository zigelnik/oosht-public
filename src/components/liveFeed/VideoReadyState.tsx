/**
 * Video Ready State component that displays video thumbnail with play button.
 * Shows when video is ready to be played.
 */
import React from 'react';
import styles from './VideoReadyState.module.css';

interface VideoReadyStateProps {
  videoUrl: string;
  onPlay: () => void;
}

const VideoReadyState: React.FC<VideoReadyStateProps> = ({ 
  videoUrl, 
  onPlay 
}) => {
  return (
    <div className={styles.videoReadyContainer}>
      <div className={styles.videoThumbnailContainer}>
        <video
          src={videoUrl}
          className={styles.videoThumbnail}
          preload="metadata"
        />
        <div className={styles.playButtonOverlay} onClick={onPlay}>
          <div className={styles.playButton}>
            ▶
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoReadyState;

