/**
 * Appearance Tab Styles
 */

import React from 'react';

export const fieldWrapperStyle: React.CSSProperties = {
  marginBottom: '20px',
  direction: 'rtl'
};

export const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: '16px',
  fontWeight: '700',
  color: '#333333',
  textAlign: 'right',
  marginBottom: '10px',
  display: 'block'
};

export const fieldContainerStyle: React.CSSProperties = {
  backgroundColor: 'white',
  border: '1px solid #d9d9d9',
  borderRadius: '10px',
  padding: '12px 20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  direction: 'rtl',
  gap: '12px'
};

export const inputFieldStyle: React.CSSProperties = {
  flex: 1,
  border: 'none',
  fontSize: '16px',
  fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  textAlign: 'right',
  direction: 'rtl',
  backgroundColor: 'transparent',
  outline: 'none',
  color: '#333333'
};

export const panelStyle: React.CSSProperties = {
  backgroundColor: 'white',
  borderRadius: '10px',
  boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
  padding: '16px',
  width: '420px'
};

export const containerWithButtonsStyle: React.CSSProperties = {
  display: 'flex',
  gap: '200px',
  alignItems: 'flex-start',
  justifyContent: 'flex-start',
  direction: 'rtl',
  width: '100%'
};

export const buttonGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
  alignItems: 'center',
  justifyContent: 'flex-start',
  height: '100%',
  paddingTop: '0'
};

export const actionButtonsStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  gap: '15px',
  alignItems: 'center',
  justifyContent: 'center'
};

export const mockupContainerStyle: React.CSSProperties = {
  position: 'relative',
  width: '280px',
  height: '600px',
  backgroundColor: '#0a0a0a',
  borderRadius: '32px',
  padding: '12px',
  boxShadow: '0 25px 70px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.1)',
  border: '2px solid #1a1a1a'
};

export const mockupScreenStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  backgroundColor: 'transparent',
  borderRadius: '24px',
  overflow: 'hidden',
  position: 'relative'
};

export const mockupCameraStyle: React.CSSProperties = {
  position: 'absolute',
  top: '8px',
  left: '50%',
  transform: 'translateX(-50%)',
  width: '12px',
  height: '12px',
  backgroundColor: '#0a0a0a',
  borderRadius: '50%',
  zIndex: 10,
  border: '1px solid #333'
};

export const separatorStyle: React.CSSProperties = {
  width: '100%',
  height: '1px',
  backgroundColor: '#e0e0e0',
  margin: '30px 0'
};

export const videoSectionStyle: React.CSSProperties = {
  marginTop: '40px',
  padding: '20px',
  backgroundColor: 'white',
  borderRadius: '10px',
  boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
  direction: 'rtl',
  width: '420px'
};

