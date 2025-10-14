/**
 * Event Component Styles
 * 
 * This file centralizes all the styles used across the event components.
 * By keeping styles in one place, we can ensure visual consistency and
 * make it easier to update the appearance of multiple components at once.
 * Each style is typed as React.CSSProperties for type safety.
 */

import React from 'react';

export const styles = {
  container: {
    padding: '16px',
    maxWidth: '1200px',
    margin: '0 auto',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column'
  } as React.CSSProperties,

  card: {
    border: 'none',
    borderRadius: '16px',
    padding: '20px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    backgroundColor: '#E8E8E8',
    marginTop: '16px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  } as React.CSSProperties,

  tabsContainer: {
    display: 'flex',
    borderBottom: '2px solid #D0D0D0',
    marginBottom: '16px',
    direction: 'rtl' as const,
    backgroundColor: 'transparent',
    padding: '0 0 12px 0',
    flexShrink: 0
  } as React.CSSProperties,

  tab: {
    padding: '15px 30px',
    cursor: 'pointer',
    borderBottom: '4px solid transparent',
    fontWeight: '500',
    transition: 'all 0.3s',
    marginRight: '20px',
    fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: '22px',
    color: '#333333',
    backgroundColor: 'transparent',
    position: 'relative',
    marginBottom: '-2px'
  } as React.CSSProperties,

  activeTab: {
    borderBottom: '4px solid #FF066C',
    fontWeight: '700',
    color: '#FF066C'
  } as React.CSSProperties,

  formGroup: {
    marginBottom: '15px'
  } as React.CSSProperties,

  input: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '16px'
  } as React.CSSProperties,
  
  button: {
    padding: '10px 20px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginRight: '10px'
  } as React.CSSProperties,
  
  deleteButton: {
    padding: '10px 20px',
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  } as React.CSSProperties,
  
  editButton: {
    padding: '10px 20px',
    backgroundColor: '#2196F3',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginRight: '10px'
  } as React.CSSProperties,
  
  errorMessage: {
    padding: '10px',
    backgroundColor: '#ffebee',
    color: '#d32f2f',
    borderRadius: '4px',
    marginBottom: '20px'
  } as React.CSSProperties,
  
  propertyLabel: {
    width: '120px',
    fontWeight: 'bold'
  } as React.CSSProperties,
  
  propertyRow: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '10px'
  } as React.CSSProperties,
  
  liveFeedLinkBox: {
    padding: '10px',
    backgroundColor: '#f5f5f5',
    borderRadius: '4px',
    marginBottom: '15px',
    wordBreak: 'break-all'
  } as React.CSSProperties,
  
  backButton: {
    padding: '12px 24px',
    backgroundColor: 'transparent',
    color: '#FF066C',
    border: '2px solid #FF066C',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: '600',
    fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    transition: 'all 0.3s ease'
  } as React.CSSProperties,
  
  sectionDivider: {
    marginTop: '20px',
    borderTop: '1px solid #eee',
    paddingTop: '20px'
  } as React.CSSProperties,

  buttonContainer: {
    display: 'flex',
    gap: '55px',
    justifyContent: 'center',
    marginTop: '30px',
    direction: 'rtl'
  } as React.CSSProperties,

  saveButton: {
    padding: '14px 40px',
    backgroundColor: '#FF066C',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '18px',
    fontWeight: '700',
    fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    boxShadow: '0 6px 14px rgba(255, 6, 108, 0.35)',
    transition: 'all 0.3s ease',
    minWidth: '170px',
    textAlign: 'center',
    whiteSpace: 'nowrap'
  } as React.CSSProperties,

  cancelButton: {
    padding: '14px 40px',
    backgroundColor: '#311F62',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '18px',
    fontWeight: '700',
    fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    transition: 'all 0.3s ease',
    minWidth: '170px',
    textAlign: 'center',
    whiteSpace: 'nowrap'
  } as React.CSSProperties,
  
  copyButton: {
    padding: '8px 16px',
    backgroundColor: '#607d8b',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginRight: '10px'
  } as React.CSSProperties,
  
  viewButton: {
    padding: '8px 16px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  } as React.CSSProperties,
  
  qrButton: {
    padding: '8px 16px',
    backgroundColor: '#9c27b0',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  } as React.CSSProperties,

  eventHeader: {
    backgroundColor: '#C4ADEF',
    border: '1px solid #000000',
    borderRadius: '13.505px',
    padding: '25px 40px 0 0',
    marginBottom: '30px',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    minHeight: '160px',
    position: 'relative',
    overflow: 'visible'
  } as React.CSSProperties,

  eventHeaderContent: {
    width: '100%',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '40px'
  } as React.CSSProperties,

  eventHeaderIllustration: {
    width: '250px',
    flexShrink: 0,
    marginLeft: '-20px',
    marginTop: '-50px',
    position: 'relative' as const,
    zIndex: 1
  } as React.CSSProperties,

  eventHeaderText: {
    flex: 1,
    textAlign: 'right' as const,
    direction: 'rtl' as const,
    color: '#000000',
    paddingRight: '40px',
    paddingTop: '10px',
    fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  } as React.CSSProperties,

  eventHeaderTitle: {
    fontSize: '38px',
    fontWeight: '700',
    margin: '0 0 12px 0',
    color: '#FF006C',
    lineHeight: '1.1',
    fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  } as React.CSSProperties,

  eventHeaderDescription: {
    fontSize: '20px',
    fontWeight: '400',
    lineHeight: '1.0',
    margin: '0',
    marginTop: '20px',
    color: '#000000',
    maxWidth: '580px',
    marginLeft: 'auto',
    fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  } as React.CSSProperties
}; 