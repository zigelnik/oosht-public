/**
 * Utility functions for the Live Feed feature.
 * This file contains helper functions for formatting timestamps,
 * converting files to Base64, and managing theme styles for the UI.
 */

// Maximum size for image uploads (in bytes) - 700KB to stay safely under Firestore's 1MB limit
export const MAX_IMAGE_SIZE = 700 * 1024;

/**
 * Formats a timestamp to a human-readable time
 */
export const formatPostTime = (timestamp: any): string => {
  if (!timestamp) return '';
  
  try {
    // For Firestore timestamps
    if (timestamp.toDate) {
      return new Date(timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    // For regular timestamps
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
};

/**
 * Converts a file to a Base64 string
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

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