/**
 * Styles for the Live Feed feature
 * Contains theme styles, component-specific styles, and style utility functions
 */
import React from 'react';

// Maximum size for image uploads (in bytes) - 700KB to stay safely under Firestore's 1MB limit
export const MAX_IMAGE_SIZE = 700 * 1024;

/**
 * Get default theme styles based on the event theme
 */
export const getThemeStyles = (theme: string | undefined) => {
  switch (theme) {
    case 'Modern':
      return {
        containerStyle: {
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
        },
        headerStyle: {
          borderRadius: '8px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        },
        formStyle: {
          borderRadius: '8px'
        },
        carouselContainerStyle: {
          borderRadius: '12px',
          boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
        }
      };
    case 'Classic':
      return {
        containerStyle: {
          border: '1px solid #d0d0d0',
          borderRadius: '4px'
        },
        messagesContainerStyle: {
          backgroundColor: '#fafafa'
        },
        carouselContainerStyle: {
          backgroundColor: '#fafafa',
          border: '1px solid #d0d0d0'
        }
      };
    case 'Elegant':
      return {
        containerStyle: {
          padding: '30px'
        },
        headerStyle: {
          fontFamily: 'Georgia, serif'
        },
        eventInfoStyle: {
          fontStyle: 'italic'
        }
      };
    case 'Playful':
      return {
        containerStyle: {
          borderRadius: '20px'
        },
        headerStyle: {
          borderRadius: '16px'
        },
        inputStyle: {
          borderRadius: '20px',
          border: '2px solid #ddd'
        },
        carouselContainerStyle: {
          borderRadius: '20px'
        },
        carouselImageContainerStyle: {
          borderRadius: '16px'
        }
      };
    case 'Minimal':
      return {
        containerStyle: {
          boxShadow: 'none',
          border: '1px solid #eee'
        },
        headerStyle: {
          boxShadow: 'none',
          borderBottom: '1px solid #eee',
          backgroundColor: 'transparent',
          color: '#333'
        },
        carouselContainerStyle: {
          boxShadow: 'none',
          border: '1px solid #eee'
        }
      };
    default:
      return {};
  }
};

// Base styles for the LiveFeed page
export const createBaseStyles = (event: any) => {
  const containerStyle: React.CSSProperties = {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: event?.designSettings?.font || 'Arial, sans-serif'
  };
  
  const headerStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    backgroundColor: event?.designSettings?.primaryColor || '#4CAF50',
    color: '#fff',
    borderRadius: '8px',
    padding: '10px 20px'
  };
  
  const eventInfoStyle: React.CSSProperties = {
    padding: '15px',
    backgroundColor: '#f0f8ff',
    borderRadius: '8px',
    marginBottom: '20px',
    borderLeft: `4px solid ${event?.designSettings?.secondaryColor || '#2196F3'}`
  };
  
  const formStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  };
  
  const inputStyle: React.CSSProperties = {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '16px'
  };
  
  const buttonStyle: React.CSSProperties = {
    padding: '10px 20px',
    backgroundColor: event?.designSettings?.primaryColor || '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px'
  };
  
  const messageStyle: React.CSSProperties = {
    padding: '10px 15px',
    borderRadius: '8px',
    margin: '10px 0',
    maxWidth: '80%',
    wordBreak: 'break-word'
  };

  return {
    containerStyle,
    headerStyle,
    eventInfoStyle,
    formStyle,
    inputStyle,
    buttonStyle,
    messageStyle
  };
};

// Generate event-specific styles
export const createEventStyles = (event: any, messageStyle: React.CSSProperties, buttonStyle: React.CSSProperties) => {
  return {
    buttonStyle,
    userMessageStyle: {
      ...messageStyle,
      backgroundColor: `${event?.designSettings?.primaryColor || '#4CAF50'}22`, // Add transparency
      border: `1px solid ${event?.designSettings?.primaryColor || '#4CAF50'}44`,
      alignSelf: 'flex-end'
    },
    otherMessageStyle: {
      ...messageStyle,
      backgroundColor: '#f5f5f5',
      border: '1px solid #e0e0e0',
      alignSelf: 'flex-start'
    }
  };
};

// Generate combined styles with theme overrides
export const createCombinedStyles = (baseStyles: any, themeStyles: any) => {
  return {
    containerStyle: { ...baseStyles.containerStyle, ...(themeStyles.containerStyle || {}) },
    headerStyle: { ...baseStyles.headerStyle, ...(themeStyles.headerStyle || {}) },
    eventInfoStyle: { ...baseStyles.eventInfoStyle, ...(themeStyles.eventInfoStyle || {}) },
    formStyle: { ...baseStyles.formStyle, ...(themeStyles.formStyle || {}) },
    inputStyle: { ...baseStyles.inputStyle, ...(themeStyles.inputStyle || {}) },
    buttonStyle: { ...baseStyles.buttonStyle }
  };
};

// Modal styles
export const modalStyles = {
  overlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  content: {
    position: 'relative',
    top: 'auto',
    left: 'auto',
    right: 'auto',
    bottom: 'auto',
    width: '90%',
    maxWidth: '500px',
    padding: '20px',
    borderRadius: '8px'
  }
};

// Floating Action Button styles
export const floatingActionButtonStyle: React.CSSProperties = {
  position: 'fixed',
  bottom: '20px',
  right: '20px',
  width: '60px',
  height: '60px',
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  border: 'none',
  fontSize: '24px',
  cursor: 'pointer',
  boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
  zIndex: 1000
}; 