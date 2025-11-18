/**
 * Hook for managing guest identity, authentication, and onboarding
 * Handles localStorage persistence and event manager detection
 */

import { useState, useEffect } from 'react';
import { signOut } from 'firebase/auth';
import { v4 as uuidv4 } from 'uuid';
import { auth } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import { EventData } from '@/features/live-feed';

export const useGuestIdentity = (
  eventId: string | string[] | undefined,
  event: EventData | null,
  authLoading: boolean
) => {
  const { user, profile } = useAuth();
  const [guestName, setGuestName] = useState('');
  const [guestId, setGuestId] = useState('');
  const [showGuestOnboarding, setShowGuestOnboarding] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isEventManager, setIsEventManager] = useState(false);

  // Check if user is event manager/owner
  useEffect(() => {
    if (event && user && !user.isAnonymous) {
      setIsEventManager(event.userId === user.uid);
    } else {
      setIsEventManager(false);
    }
  }, [event, user]);

  // Handle authentication status and guest name
  useEffect(() => {
    if (!authLoading && eventId) {
      const isUserAuthenticated = !!user && !user.isAnonymous && !!profile;

      // Safari fix: Check for both authenticated user AND valid profile
      if (user && !user.isAnonymous && !profile) {
        signOut(auth).catch(() => {});
        return;
      }

      setIsAuthenticated(isUserAuthenticated);

      // If user is event manager, skip guest onboarding
      if (isUserAuthenticated && event && event.userId === user?.uid) {
        setGuestName(profile?.name || '');
        setShowGuestOnboarding(false);
        return;
      }

      if (!isUserAuthenticated) {
        // For non-authenticated users (guests), check localStorage
        const eventSpecificGuestName = `guestName_${eventId}`;
        const storedGuestName =
          typeof window !== 'undefined'
            ? localStorage.getItem(eventSpecificGuestName)
            : null;
        if (!storedGuestName) {
          setShowGuestOnboarding(true);
        } else {
          setGuestName(storedGuestName);
          setShowGuestOnboarding(false);
        }
      } else if (profile?.name) {
        // For authenticated users who are NOT event managers, treat as guests
        setGuestName(profile.name);
        setShowGuestOnboarding(false);
      }
    }
  }, [authLoading, user, profile, eventId, event]);

  // Generate or retrieve guest ID from localStorage (event-specific)
  useEffect(() => {
    if (isEventManager || !eventId) return;

    const eventSpecificGuestId = `guestId_${eventId}`;
    const storedGuestId =
      typeof window !== 'undefined'
        ? localStorage.getItem(eventSpecificGuestId)
        : null;

    if (storedGuestId) {
      setGuestId(storedGuestId);
    } else if (isAuthenticated && user?.uid) {
      setGuestId(user.uid);
      localStorage.setItem(eventSpecificGuestId, user.uid);
    } else {
      const newGuestId = uuidv4();
      setGuestId(newGuestId);
      localStorage.setItem(eventSpecificGuestId, newGuestId);
    }
  }, [eventId, isAuthenticated, isEventManager, user]);

  const handleGuestOnboardingComplete = (name: string) => {
    setGuestName(name);
    if (eventId) {
      localStorage.setItem(`guestName_${eventId}`, name);
    }
    setShowGuestOnboarding(false);
  };

  return {
    guestId,
    guestName,
    setGuestName,
    showGuestOnboarding,
    handleGuestOnboardingComplete,
    isAuthenticated,
    isEventManager,
  };
};

