/**
 * Gallery Header Component
 */

import React from 'react';

interface GalleryHeaderProps {
  publicGalleryUrl: string;
  onOpenGallery: () => void;
  onCopyUrl: () => void;
}

export const GalleryHeader: React.FC<GalleryHeaderProps> = ({
  publicGalleryUrl,
  onOpenGallery,
  onCopyUrl
}) => {
  const viewGalleryButtonStyle: React.CSSProperties = {
    backgroundColor: '#4CAF50',
    color: 'white',
    border: '2px solid #45a049',
    borderRadius: '8px',
    padding: '14px 32px',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    boxShadow: '0 2px 6px rgba(76, 175, 80, 0.3)',
    whiteSpace: 'nowrap' as const,
    marginBottom: '15px',
  };

  const urlContainerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#f8f9fa',
    border: '1px solid #ddd',
    borderRadius: '6px',
    padding: '10px 15px',
    maxWidth: '600px',
    margin: '0 auto',
  };

  const urlInputStyle: React.CSSProperties = {
    flex: 1,
    border: 'none',
    outline: 'none',
    fontSize: '14px',
    color: '#333',
    backgroundColor: 'transparent',
    textAlign: 'center' as const,
  };

  const copyButtonStyle: React.CSSProperties = {
    backgroundColor: '#2196F3',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    padding: '8px 16px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
    whiteSpace: 'nowrap' as const,
  };

  if (!publicGalleryUrl) return null;

  return (
    <div style={{ textAlign: 'center', marginBottom: '20px' }}>
      <button
        style={viewGalleryButtonStyle}
        onClick={onOpenGallery}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#45a049';
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(76, 175, 80, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = '#4CAF50';
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 2px 6px rgba(76, 175, 80, 0.3)';
        }}
      >
        <span style={{ fontSize: '18px' }}>🌐</span>
        <span>צפיה בגלריה</span>
      </button>
      
      <div style={urlContainerStyle}>
        <input
          type="text"
          value={publicGalleryUrl}
          readOnly
          style={urlInputStyle}
        />
        <button
          style={copyButtonStyle}
          onClick={onCopyUrl}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#1976D2';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#2196F3';
          }}
        >
          📋 העתק
        </button>
      </div>
    </div>
  );
};

