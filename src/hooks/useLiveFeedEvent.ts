/**
 * Hook for fetching and managing event data with real-time updates
 * Uses Firestore onSnapshot for real-time synchronization
 */

import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { EventData } from '@/features/live-feed';

export const useLiveFeedEvent = (eventId: string | string[] | undefined) => {
  const [event, setEvent] = useState<EventData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    
    setIsLoading(true);
    const eventDocRef = doc(db, 'events', eventId as string);
    
    const unsubscribe = onSnapshot(
      eventDocRef,
      (eventDoc) => {
        if (!eventDoc.exists()) {
          setError('Event not found');
          setIsLoading(false);
          return;
        }
        
        const eventData = eventDoc.data();
        setEvent({
          id: eventDoc.id,
          name: eventData.name,
          date: eventData.date,
          type: eventData.type,
          location: eventData.location,
          liveFeedUrl: eventData.liveFeedUrl,
          userId: eventData.userId,
          moderationEnabled: eventData.moderationEnabled || false,
          imageModerationEnabled: eventData.imageModerationEnabled || false,
          vendorModerationEnabled: eventData.vendorModerationEnabled !== undefined ? eventData.vendorModerationEnabled : true,
          maxTextPostsPerGuest: eventData.maxTextPostsPerGuest ?? 5,
          maxPhotoPostsPerGuest: eventData.maxPhotoPostsPerGuest ?? 5,
          imageTransitionSpeed: eventData.imageTransitionSpeed ?? 2000,
          profanityFilterEnabled: eventData.profanityFilterEnabled !== undefined ? eventData.profanityFilterEnabled : true,
          galleryUploadDisabled: eventData.galleryUploadDisabled !== undefined ? eventData.galleryUploadDisabled : true,
          imageCommentsDisabled: eventData.imageCommentsDisabled !== undefined ? eventData.imageCommentsDisabled : false,
          isManuallyUnlocked: eventData.isManuallyUnlocked ?? false,
          presentationVideoUrl: eventData.presentationVideoUrl,
          presentationVideoEnabled: eventData.presentationVideoEnabled || false,
          presentationVideoState: eventData.presentationVideoState || 'idle',
          designSettings: eventData.designSettings || {
            theme: 'Default',
            primaryColor: '#4CAF50',
            secondaryColor: '#2196F3',
            font: 'Arial, sans-serif',
            logoUrl: '',
            bgImgUrl: undefined,
            logoSize: undefined,
            topText: undefined,
            bottomText: undefined,
          },
          useLegacyFeed: eventData.useLegacyFeed ?? false,
          vendorLogos: eventData.vendorLogos || [],
          vendorCarouselEnabled: eventData.vendorCarouselEnabled || false,
        });
        setIsLoading(false);
      },
      (err) => {
        console.error('Error fetching event:', err);
        setError('Failed to load event details');
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [eventId]);

  return { event, isLoading, error };
};

