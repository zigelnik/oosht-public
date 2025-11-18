/**
 * Gallery Grid Component
 */

import React, { useState, useEffect } from 'react';
import { Post } from '@/features/live-feed';
import {
  gridStyle,
  imageCardStyle,
  imageCardHoverStyle,
  imageStyle,
  imageOverlayStyle,
  authorNameStyle,
  timestampStyle,
  imageCardHiddenStyle,
  hiddenBadgeStyle,
  deleteIconStyle,
  deleteIconVisibleStyle,
  hideIconStyle,
  hideIconVisibleStyle,
  deleteIconMobileStyle,
  hideIconMobileStyle,
} from '../styles';
import { formatPostTime } from '../utils';

interface GalleryGridProps {
  photos: Post[];
  onImageClick: (post: Post) => void;
  onDeleteClick: (post: Post) => void;
  onHideClick: (post: Post) => void;
}

export const GalleryGrid: React.FC<GalleryGridProps> = ({
  photos,
  onImageClick,
  onDeleteClick,
  onHideClick
}) => {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const getDeleteIconStyle = (): React.CSSProperties => {
    if (isMobile) {
      return {
        ...deleteIconStyle,
        width: '28px',
        height: '28px',
        fontSize: '12px',
        top: '8px',
        right: '8px',
        padding: '4px',
        minWidth: '28px',
        minHeight: '28px',
      };
    }
    return deleteIconStyle;
  };

  const getHideIconStyle = (): React.CSSProperties => {
    if (isMobile) {
      return {
        ...hideIconStyle,
        width: '28px',
        height: '28px',
        fontSize: '12px',
        top: '8px',
        left: '8px',
        padding: '4px',
        minWidth: '28px',
        minHeight: '28px',
      };
    }
    return hideIconStyle;
  };

  return (
    <div style={gridStyle}>
      {photos.map((post) => {
        const isHidden = post.status === 'hidden';
        const isHovered = hoveredCard === post.id;

        return (
          <div
            key={post.id}
            style={{
              ...imageCardStyle,
              ...(isHidden ? imageCardHiddenStyle : {}),
              ...(isHovered ? imageCardHoverStyle : {})
            }}
            onMouseEnter={() => setHoveredCard(post.id)}
            onMouseLeave={() => setHoveredCard(null)}
          >
            <img
              src={post.imageUrl}
              alt={`Photo by ${post.guestName}`}
              style={imageStyle}
              loading="lazy"
              onClick={() => onImageClick(post)}
            />
            {isHidden && (
              <div style={hiddenBadgeStyle}>
                👁️‍🗨️ מוסתר
              </div>
            )}
            {isMobile && (
              <>
                <button
                  data-delete-icon
                  style={{
                    ...getDeleteIconStyle(),
                    ...deleteIconVisibleStyle,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteClick(post);
                  }}
                  title="Delete photo"
                >
                  🗑️
                </button>
                {!isHidden && (
                  <button
                    data-hide-icon
                    style={{
                      ...getHideIconStyle(),
                      ...hideIconVisibleStyle,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onHideClick(post);
                    }}
                    title="Hide photo"
                  >
                    👁️‍🗨️
                  </button>
                )}
                {isHidden && (
                  <button
                    data-hide-icon
                    style={{
                      ...getHideIconStyle(),
                      ...hideIconVisibleStyle,
                      backgroundColor: 'rgba(76, 175, 80, 0.8)',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onHideClick(post);
                    }}
                    title="Unhide photo"
                  >
                    👁️
                  </button>
                )}
              </>
            )}
            {!isMobile && (
              <>
                <button
                  data-delete-icon
                  style={{
                    ...getDeleteIconStyle(),
                    ...(isHovered ? deleteIconVisibleStyle : {})
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteClick(post);
                  }}
                  title="Delete photo"
                >
                  🗑️
                </button>
                {!isHidden && (
                  <button
                    data-hide-icon
                    style={{
                      ...getHideIconStyle(),
                      ...(isHovered ? hideIconVisibleStyle : {})
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onHideClick(post);
                    }}
                    title="Hide photo"
                  >
                    👁️‍🗨️
                  </button>
                )}
                {isHidden && (
                  <button
                    data-hide-icon
                    style={{
                      ...getHideIconStyle(),
                      ...hideIconVisibleStyle,
                      backgroundColor: 'rgba(76, 175, 80, 0.8)',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onHideClick(post);
                    }}
                    title="Unhide photo"
                  >
                    👁️
                  </button>
                )}
              </>
            )}
            <div style={imageOverlayStyle}>
              <div style={authorNameStyle}>{post.guestName}</div>
              <div style={timestampStyle}>
                {formatPostTime(post.createdAt)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

