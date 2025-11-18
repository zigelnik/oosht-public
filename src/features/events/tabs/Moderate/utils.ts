/**
 * Moderate Tab Utility Functions
 */

/**
 * Format date for display
 */
export const formatDate = (timestamp: any): string => {
  if (!timestamp) return '';
  try {
    const date = timestamp._seconds 
      ? new Date(timestamp._seconds * 1000)
      : timestamp.toDate 
      ? timestamp.toDate() 
      : new Date(timestamp);
    return new Intl.DateTimeFormat('he-IL', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch {
    return '';
  }
};

