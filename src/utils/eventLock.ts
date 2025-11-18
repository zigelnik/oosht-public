/**
 * Event Lock Utility
 * 
 * Determines if an event is locked based on:
 * 1. Manual unlock status (admin override)
 * 2. Automatic lock: event date + 24 hours
 * 
 * Events are automatically locked 24 hours after the event date.
 * Admins can manually unlock events, which bypasses the automatic lock.
 */

import { EventData } from '@/features/live-feed';

/**
 * Checks if an event is currently locked
 * @param event The event data object
 * @returns true if the event is locked, false if unlocked
 */
export const isEventLocked = (event: EventData | null): boolean => {
  if (!event || !event.date) {
    // If no event or date, consider it unlocked (edge case)
    return false;
  }

  // If manually unlocked by admin, event is always unlocked
  if (event.isManuallyUnlocked === true) {
    return false;
  }

  try {
    // Parse event date (format: YYYY-MM-DD from HTML date input)
    const eventDate = new Date(event.date);
    
    // Validate date
    if (isNaN(eventDate.getTime())) {
      console.warn('Invalid event date:', event.date);
      return false; // If date is invalid, don't lock
    }

    // Set to end of day (23:59:59) for the event date
    eventDate.setHours(23, 59, 59, 999);

    // Add 24 hours
    const lockTime = new Date(eventDate.getTime() + 24 * 60 * 60 * 1000);

    // Check if current time is past the lock time
    const now = new Date();
    return now > lockTime;
  } catch (error) {
    console.error('Error calculating event lock status:', error);
    return false; // On error, don't lock (fail open)
  }
};

