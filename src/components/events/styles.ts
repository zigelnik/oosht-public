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
    padding: '20px',
    maxWidth: '800px',
    margin: '0 auto'
  } as React.CSSProperties,

  card: {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '25px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    backgroundColor: 'white',
    marginTop: '20px'
  } as React.CSSProperties,

  tabsContainer: {
    display: 'flex',
    borderBottom: '1px solid #ddd',
    marginBottom: '20px'
  } as React.CSSProperties,

  tab: {
    padding: '10px 20px',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    fontWeight: 'normal',
    transition: 'all 0.3s',
    marginRight: '10px'
  } as React.CSSProperties,

  activeTab: {
    borderBottom: '2px solid #4CAF50',
    fontWeight: 'bold',
    color: '#4CAF50'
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
    padding: '8px 16px',
    backgroundColor: '#607d8b',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  } as React.CSSProperties,
  
  sectionDivider: {
    marginTop: '20px',
    borderTop: '1px solid #eee',
    paddingTop: '20px'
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
  } as React.CSSProperties
}; 