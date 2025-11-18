/**
 * Gallery Info Component
 */

import React from 'react';
import { Post } from '@/features/live-feed';

interface GalleryInfoProps {
  imagePosts: Post[];
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

export const GalleryInfo: React.FC<GalleryInfoProps> = ({
  imagePosts,
  totalPages,
  startIndex,
  endIndex
}) => {
  const galleryInfoBoxStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '20px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    textAlign: 'right' as const,
  };

  const galleryTitleStyle: React.CSSProperties = {
    fontSize: '18px',
    fontWeight: 'bold',
    margin: 0,
    marginBottom: '12px',
    textAlign: 'right' as const,
  };

  const galleryDescriptionStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#666',
    marginBottom: '12px',
    textAlign: 'right' as const,
    lineHeight: '1.5',
  };

  const galleryStatsStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#666',
    textAlign: 'right' as const,
  };

  return (
    <div style={galleryInfoBoxStyle}>
      <h3 style={galleryTitleStyle}>
        גלריית האירוע ({imagePosts.length} תמונ{imagePosts.length !== 1 ? 'ות' : 'ה'})
      </h3>
      
      <p style={galleryDescriptionStyle}>
        כאן תוכלו לצפות, להסתיר ולמחוק תמונות שהועלו לדף האירוע שלכם
      </p>
      
      {totalPages > 1 && (
        <div style={galleryStatsStyle}>
          מציג {startIndex + 1}-{Math.min(endIndex, imagePosts.length)} מתוך {imagePosts.length}
        </div>
      )}
    </div>
  );
};

