/**
 * Utility functions for the Live Feed feature.
 * This file contains helper functions for data processing and formatting.
 */

// Import Firebase types
import { Timestamp } from 'firebase/firestore';

// Re-export the MAX_IMAGE_SIZE from the styles file
export { MAX_IMAGE_SIZE } from '@/styles/liveFeed';

/**
 * Formats a timestamp to a human-readable time in 24-hour format
 */
export const formatPostTime = (timestamp: Timestamp | Date | number): string => {
  if (!timestamp) return '';
  
  try {
    // For Firestore timestamps
    if (typeof timestamp === 'object' && 'toDate' in timestamp) {
      return new Date(timestamp.toDate()).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
    }
    
    // For regular timestamps
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  } catch {
    // Silently fail and return empty string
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

