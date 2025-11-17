import React from 'react';
import styles from './LikeButton.module.css';

interface LikeButtonProps {
  liked: boolean;
  likesCount: number;
  onClick: () => void;
  disabled?: boolean;
}

const LikeButton: React.FC<LikeButtonProps> = ({
  liked,
  likesCount,
  onClick,
  disabled = false,
}) => {
  return (
    <button
      className={`${styles.likeButton} ${liked ? styles.liked : ''}`}
      onClick={onClick}
      disabled={disabled}
      type="button"
      aria-label={liked ? 'Unlike' : 'Like'}
    >
      <svg
        className={styles.heartIcon}
        viewBox="0 0 24 24"
        fill={liked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
      <span className={styles.likesCount}>{likesCount}</span>
    </button>
  );
};

export default LikeButton;

