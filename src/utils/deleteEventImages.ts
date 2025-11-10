/**
 * Utility function to delete all images associated with an event from R2 storage
 * This includes:
 * - Post images (from posts with type='image')
 * - Event design images (logoUrl, bgImgUrl)
 * - Vendor images
 * - Any other images stored under the eventId prefix
 * 
 * Uses prefix-based deletion for reliability, which directly queries R2 storage
 * and doesn't depend on Firestore data.
 */

import { EventData } from '@/components/events/types';

export interface DeleteEventImagesResult {
  deleted: number;
  failed: number;
  errors: string[];
}

/**
 * Delete all images associated with an event using prefix-based deletion
 * This is more reliable than collecting URLs from Firestore posts
 * @param eventId - The ID of the event to delete images for
 * @param event - Optional event data (currently unused but kept for API compatibility)
 * @returns Result object with deletion counts and errors
 */
export async function deleteEventImages(
  eventId: string,
  event?: EventData | null
): Promise<DeleteEventImagesResult> {
  const result: DeleteEventImagesResult = {
    deleted: 0,
    failed: 0,
    errors: []
  };

  try {
    // Use the prefix-based deletion API which directly queries R2 storage
    // This is more reliable than collecting URLs from Firestore posts
    const response = await fetch('/api/r2/delete-event-images', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorData.error || `Failed to delete event images: ${response.statusText}`);
    }

    const deleteResult = await response.json();
    result.deleted = deleteResult.deleted || 0;
    
    if (deleteResult.errors && Array.isArray(deleteResult.errors)) {
      result.failed = deleteResult.errors.length;
      result.errors = deleteResult.errors;
    }

  } catch (error: any) {
    result.failed = 1;
    const errorMessage = error?.message || 'Unknown error';
    result.errors.push(`Error deleting event images: ${errorMessage}`);
  }

  return result;
}
