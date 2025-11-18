/**
 * Moderate Tab Styles
 */

import React from 'react';

export const containerStyle: React.CSSProperties = {
  padding: '20px 0',
  direction: 'rtl',
  textAlign: 'right',
  fontFamily: 'Assistant, sans-serif'
};

export const sectionStyle: React.CSSProperties = {
  direction: 'rtl',
  marginBottom: '30px',
  fontFamily: 'Assistant, sans-serif'
};

export const toggleContainerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '15px',
  backgroundColor: '#f9f9f9',
  borderRadius: '8px',
  marginBottom: '20px',
  justifyContent: 'flex-start',
  direction: 'ltr',
  fontFamily: 'Assistant, sans-serif'
};

export const toggleStyle: React.CSSProperties = {
  position: 'relative',
  display: 'inline-block',
  width: '60px',
  height: '30px'
};

export const toggleInputStyle: React.CSSProperties = {
  opacity: 0,
  width: 0,
  height: 0
};

export const toggleSliderStyle = (enabled: boolean): React.CSSProperties => ({
  position: 'absolute',
  cursor: 'pointer',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: enabled ? '#4CAF50' : '#ccc',
  transition: '0.4s',
  borderRadius: '34px',
  opacity: 1
});

export const sliderBeforeStyle = (enabled: boolean): React.CSSProperties => ({
  position: 'absolute',
  content: '""',
  height: '22px',
  width: '22px',
  left: enabled ? '34px' : '4px',
  bottom: '4px',
  backgroundColor: 'white',
  transition: '0.4s',
  borderRadius: '50%'
});

export const gridContainerStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
  gap: '16px',
  marginTop: '20px',
  fontFamily: 'Assistant, sans-serif'
};

export const cardStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  overflow: 'hidden',
  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  transition: 'box-shadow 0.2s',
  fontFamily: 'Assistant, sans-serif'
};

export const thumbnailContainerStyle: React.CSSProperties = {
  width: '100%',
  height: '150px',
  backgroundColor: '#f5f5f5',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden'
};

export const thumbnailStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'cover'
};

export const textContentStyle: React.CSSProperties = {
  padding: '12px',
  fontSize: '14px',
  color: '#666',
  minHeight: '80px',
  backgroundColor: '#fafafa',
  fontFamily: 'Assistant, sans-serif'
};

export const cardBodyStyle: React.CSSProperties = {
  padding: '12px',
  fontFamily: 'Assistant, sans-serif'
};

export const metaInfoStyle: React.CSSProperties = {
  fontSize: '12px',
  color: '#999',
  marginBottom: '8px',
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  fontFamily: 'Assistant, sans-serif'
};

export const buttonContainerStyle: React.CSSProperties = {
  display: 'flex',
  gap: '8px',
  marginTop: '8px'
};

export const approveButtonStyle: React.CSSProperties = {
  flex: 1,
  backgroundColor: '#4CAF50',
  color: 'white',
  border: 'none',
  padding: '8px 12px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 'bold',
  fontFamily: 'Assistant, sans-serif'
};

export const rejectButtonStyle: React.CSSProperties = {
  flex: 1,
  backgroundColor: '#f44336',
  color: 'white',
  border: 'none',
  padding: '8px 12px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 'bold',
  fontFamily: 'Assistant, sans-serif'
};

export const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '12px',
  fontSize: '11px',
  fontWeight: 'bold',
  backgroundColor: '#e3f2fd',
  color: '#1976d2',
  marginLeft: '8px',
  fontFamily: 'Assistant, sans-serif'
};

export const errorBannerStyle: React.CSSProperties = {
  padding: '12px',
  backgroundColor: '#ffebee',
  color: '#c62828',
  borderRadius: '4px',
  marginBottom: '16px',
  fontFamily: 'Assistant, sans-serif'
};

export const rejectModalStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 2000,
};

export const rejectModalContentStyle: React.CSSProperties = {
  backgroundColor: 'white',
  borderRadius: '12px',
  padding: '30px',
  maxWidth: '400px',
  width: '90%',
  textAlign: 'center',
  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
  direction: 'rtl',
  fontFamily: 'Assistant, sans-serif'
};

export const rejectModalTitleStyle: React.CSSProperties = {
  fontSize: '18px',
  fontWeight: 'bold',
  marginBottom: '20px',
  color: '#333',
  fontFamily: 'Assistant, sans-serif'
};

export const rejectModalButtonsStyle: React.CSSProperties = {
  display: 'flex',
  gap: '15px',
  justifyContent: 'center',
};

export const rejectModalButtonStyle: React.CSSProperties = {
  padding: '12px 24px',
  border: 'none',
  borderRadius: '6px',
  fontSize: '16px',
  fontWeight: '600',
  cursor: 'pointer',
  transition: 'background-color 0.2s ease',
  fontFamily: 'Assistant, sans-serif'
};

export const rejectModalButtonYesStyle: React.CSSProperties = {
  backgroundColor: '#f44336',
  color: 'white',
};

export const rejectModalButtonNoStyle: React.CSSProperties = {
  backgroundColor: '#6c757d',
  color: 'white',
};

export const rejectModalButtonDisabledStyle: React.CSSProperties = {
  opacity: 0.6,
  cursor: 'not-allowed',
};

