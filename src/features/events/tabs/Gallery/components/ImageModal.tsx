/**
 * Image Modal Component
 */

import React from 'react';
import { Post } from '@/features/live-feed';
import { formatPostTime } from '../utils';

interface ImageModalProps {
  post: Post | null;
  onClose: () => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({ post, onClose }) => {
  if (!post) return null;

  const modalStyle: React.CSSProperties = {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px',
  };

  const modalContentStyle: React.CSSProperties = {
    position: 'relative' as const,
    maxWidth: '90vw',
    maxHeight: '90vh',
    backgroundColor: 'white',
    borderRadius: '8px',
    overflow: 'hidden',
  };

  const modalImageStyle: React.CSSProperties = {
    width: '100%',
    height: 'auto',
    maxHeight: '80vh',
    objectFit: 'contain' as const,
  };

  const modalInfoStyle: React.CSSProperties = {
    padding: '20px',
    backgroundColor: 'white',
  };

  const modalAuthorStyle: React.CSSProperties = {
    fontSize: '16px',
    fontWeight: 'bold',
    marginBottom: '8px',
  };

  const modalTimestampStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#666',
    marginBottom: '8px',
  };

  const modalContentTextStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#333',
    lineHeight: '1.4',
  };

  const closeButtonStyle: React.CSSProperties = {
    position: 'absolute' as const,
    top: '10px',
    right: '10px',
    background: 'rgba(0, 0, 0, 0.5)',
    color: 'white',
    border: 'none',
    borderRadius: '50%',
    width: '40px',
    height: '40px',
    cursor: 'pointer',
    fontSize: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <div style={modalStyle} onClick={onClose}>
      <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
        <button
          style={closeButtonStyle}
          onClick={onClose}
          aria-label="Close image"
        >
          ×
        </button>
        <img
          src={post.imageUrl}
          alt={`Photo by ${post.guestName}`}
          style={modalImageStyle}
        />
        <div style={modalInfoStyle}>
          <div style={modalAuthorStyle}>
            📸 {post.guestName}
          </div>
          <div style={modalTimestampStyle}>
            {formatPostTime(post.createdAt)}
          </div>
          {post.content && (
            <div style={modalContentTextStyle}>
              {post.content}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

