/**
 * Event Data Hook
 * 
 * This hook manages the retrieval and updating of event data from Firestore.
 * It handles loading states, error handling, and data transformation.
 * The hook encapsulates all the data fetching logic, allowing components
 * to simply consume the event data without dealing with the implementation
 * details of Firebase interactions.
 */

import { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { EventData, EventFormData } from '@/features/events';
import { User } from 'firebase/auth';

export const useEventData = (id: string | string[] | undefined, user: any) => {
  const [event, setEvent] = useState<EventData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    date: '',
    type: '',
    location: '',
    moderationEnabled: false,
    presentationVideoUrl: undefined,
    presentationVideoEnabled: false,
    designSettings: {
      theme: 'Default',
      primaryColor: '#4CAF50',
      secondaryColor: '#2196F3',
      font: 'Rubik, sans-serif',
      logoUrl: '',
      logoSize: 100,
      bgImgUrl: '',
      topText: 'ברוכים הבאים לבת מצווש',
      bottomText: 'של רומי'
    }
  });
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [backgroundPreview, setBackgroundPreview] = useState<string>('');
  const [logoSize, setLogoSize] = useState<number>(100);

  // Generate liveFeedUrl using a function to ensure it's available server-side
  const getLiveFeedUrl = () => {
    if (id) {
      // Use the environment variable for the base URL if available, or fallback to window.location.origin
      const baseUrl = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_BASE_URL
        ? process.env.NEXT_PUBLIC_BASE_URL
        : typeof window !== 'undefined' ? window.location.origin : '';
        
      return `${baseUrl}/live/${id}`;
    }
    return '';
  };

  const fetchEventData = async () => {
    if (!id) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      const eventDoc = await getDoc(eventDocRef);
      
      if (!eventDoc.exists()) {
        setError('Event not found');
        setIsLoading(false);
        return;
      }
      
      const eventData = eventDoc.data();
      
      // Check if the event belongs to the current user
      if (eventData.userId !== user?.uid) {
        setError('You do not have permission to view this event');
        setIsLoading(false);
        return;
      }
      
      const fullEventData: EventData = {
        id: eventDoc.id,
        name: eventData.name,
        date: eventData.date,
        type: eventData.type,
        location: eventData.location,
        userId: eventData.userId,
        createdAt: eventData.createdAt,
        liveFeedUrl: eventData.liveFeedUrl || getLiveFeedUrl(),
        moderationEnabled: eventData.moderationEnabled || false,
        imageModerationEnabled: eventData.imageModerationEnabled || false,
        maxTextPostsPerGuest: eventData.maxTextPostsPerGuest ?? 5,
        maxPhotoPostsPerGuest: eventData.maxPhotoPostsPerGuest ?? 5,
        imageTransitionSpeed: eventData.imageTransitionSpeed ?? 2000,
        profanityFilterEnabled: eventData.profanityFilterEnabled !== undefined ? eventData.profanityFilterEnabled : true,
        galleryUploadDisabled: eventData.galleryUploadDisabled !== undefined ? eventData.galleryUploadDisabled : true,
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
          logoSize: 100,
          bgImgUrl: '',
          topText: '',
          bottomText: ''
        }
      };
      
      setEvent(fullEventData);
      setFormData({
        name: fullEventData.name,
        date: fullEventData.date,
        type: fullEventData.type,
        location: fullEventData.location,
        moderationEnabled: fullEventData.moderationEnabled || false,
        imageModerationEnabled: fullEventData.imageModerationEnabled || false,
        maxTextPostsPerGuest: fullEventData.maxTextPostsPerGuest ?? 5,
        maxPhotoPostsPerGuest: fullEventData.maxPhotoPostsPerGuest ?? 5,
        imageTransitionSpeed: fullEventData.imageTransitionSpeed ?? 2000,
        profanityFilterEnabled: fullEventData.profanityFilterEnabled !== undefined ? fullEventData.profanityFilterEnabled : true,
        galleryUploadDisabled: fullEventData.galleryUploadDisabled !== undefined ? fullEventData.galleryUploadDisabled : true,
        presentationVideoUrl: fullEventData.presentationVideoUrl,
        presentationVideoEnabled: fullEventData.presentationVideoEnabled || false,
        designSettings: fullEventData.designSettings || {
          theme: 'Default',
          primaryColor: '#4CAF50',
          secondaryColor: '#2196F3',
          font: 'Arial, sans-serif',
          logoUrl: '',
          logoSize: 100,
          bgImgUrl: '',
          topText: '',
          bottomText: ''
        }
      });
      
      if (fullEventData.designSettings?.logoUrl) {
        setLogoPreview(fullEventData.designSettings.logoUrl);
      }
      if (fullEventData.designSettings?.bgImgUrl) {
        setBackgroundPreview(fullEventData.designSettings.bgImgUrl);
      }
      if (fullEventData.designSettings?.logoSize) {
        setLogoSize(fullEventData.designSettings.logoSize);
      }
      
      // If liveFeedUrl doesn't exist in the document, save it
      if (!eventData.liveFeedUrl) {
        updateQrUrl(fullEventData.liveFeedUrl as string);
      }
      
    } catch (err: any) {
      // console.error('Error fetching event:', err);
      setError('Failed to load event details');
    } finally {
      setIsLoading(false);
    }
  };

  // Function to update QR URL in the database
  const updateQrUrl = async (url: string) => {
    if (!id || !user) return;
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      await updateDoc(eventDocRef, {
        liveFeedUrl: url
      });
    } catch (err: any) {
      // console.error('Error updating QR URL:', err);
      // Non-critical error, don't show to user
    }
  };

  // Fetch event data when component mounts or ID changes
  useEffect(() => {
    if (id && user) {
      fetchEventData();
    }
  }, [id, user]);

  return {
    event,
    setEvent,
    isLoading,
    error,
    setError,
    formData,
    setFormData,
    logoPreview,
    setLogoPreview,
    backgroundPreview,
    setBackgroundPreview,
    logoSize,
    setLogoSize,
    getLiveFeedUrl,
    updateQrUrl
  };
}; 