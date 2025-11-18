/**
 * Gallery Tab Styles
 */

import React from 'react';

export const containerStyle: React.CSSProperties = {
  padding: '20px',
  maxHeight: '70vh',
  overflowY: 'auto' as const,
};

export const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: '15px',
  marginTop: '20px',
  maxWidth: '800px',
  margin: '20px auto 0 auto',
};

export const imageCardStyle: React.CSSProperties = {
  position: 'relative' as const,
  borderRadius: '8px',
  overflow: 'hidden',
  cursor: 'pointer',
  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
  backgroundColor: '#f5f5f5',
  aspectRatio: '1',
};

export const imageCardHoverStyle: React.CSSProperties = {
  transform: 'scale(1.02)',
  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
};

export const imageStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'cover' as const,
  display: 'block',
};

export const imageOverlayStyle: React.CSSProperties = {
  position: 'absolute' as const,
  bottom: 0,
  left: 0,
  right: 0,
  background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.7))',
  color: 'white',
  padding: '10px',
  fontSize: '12px',
};

export const authorNameStyle: React.CSSProperties = {
  fontWeight: 'bold',
  marginBottom: '2px',
};

export const timestampStyle: React.CSSProperties = {
  opacity: 0.9,
};

export const emptyStateStyle: React.CSSProperties = {
  textAlign: 'center' as const,
  padding: '60px 20px',
  color: '#666',
};

export const emptyIconStyle: React.CSSProperties = {
  fontSize: '48px',
  marginBottom: '16px',
  opacity: 0.5,
};

export const emptyTitleStyle: React.CSSProperties = {
  fontSize: '18px',
  fontWeight: 'bold',
  marginBottom: '8px',
};

export const emptyDescriptionStyle: React.CSSProperties = {
  fontSize: '14px',
  lineHeight: '1.5',
};

export const loadingStateStyle: React.CSSProperties = {
  textAlign: 'center' as const,
  padding: '60px 20px',
  color: '#666',
};

export const errorStateStyle: React.CSSProperties = {
  textAlign: 'center' as const,
  padding: '60px 20px',
  color: '#d32f2f',
};

export const imageCardHiddenStyle: React.CSSProperties = {
  opacity: 0.6,
  filter: 'grayscale(30%)',
};

export const hiddenBadgeStyle: React.CSSProperties = {
  position: 'absolute' as const,
  top: '8px',
  left: '8px',
  backgroundColor: 'rgba(255, 165, 0, 0.9)',
  color: 'white',
  border: 'none',
  borderRadius: '4px',
  padding: '4px 8px',
  fontSize: '11px',
  fontWeight: 'bold',
  zIndex: 10,
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
};

export const deleteIconStyle: React.CSSProperties = {
  position: 'absolute' as const,
  top: '8px',
  right: '8px',
  backgroundColor: 'rgba(255, 0, 0, 0.8)',
  color: 'white',
  border: 'none',
  borderRadius: '50%',
  width: '32px',
  height: '32px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  fontSize: '16px',
  opacity: 0,
  transition: 'opacity 0.2s ease',
  zIndex: 10,
};

export const deleteIconVisibleStyle: React.CSSProperties = {
  opacity: 1,
};

export const hideIconStyle: React.CSSProperties = {
  position: 'absolute' as const,
  top: '8px',
  left: '8px',
  backgroundColor: 'rgba(255, 165, 0, 0.8)',
  color: 'white',
  border: 'none',
  borderRadius: '50%',
  width: '32px',
  height: '32px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  fontSize: '16px',
  opacity: 0,
  transition: 'opacity 0.2s ease',
  zIndex: 10,
};

export const hideIconVisibleStyle: React.CSSProperties = {
  opacity: 1,
};

