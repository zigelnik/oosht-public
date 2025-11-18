/**
 * Hook for tracking remaining photo posts for guests
 * Uses Firestore onSnapshot for real-time updates
 */

import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { EventData } from '@/features/live-feed';

export const useRemainingPhotoPosts = (
  guestId: string,
  eventId: string | string[] | undefined,
  isEventManager: boolean,
  event: EventData | null
) => {
  const [remainingPhotoPosts, setRemainingPhotoPosts] = useState(5);

  useEffect(() => {
    if (isEventManager) {
      setRemainingPhotoPosts(Infinity);
      return;
    }

    if (!guestId || !eventId || !event) return;

    const MAX_PHOTO_POSTS = event.maxPhotoPostsPerGuest ?? 5;
    const guestDocId = `${eventId}_${guestId}`;
    const guestRef = doc(db, 'eventGuests', guestDocId);

    const unsubscribe = onSnapshot(
      guestRef,
      (guestDoc) => {
        if (guestDoc.exists()) {
          const data = guestDoc.data();
          const photoPostCount = data?.photoPostCount ?? 0;
          // Use the current event value to ensure we have the latest maxPhotoPostsPerGuest
          const currentMaxPhotoPosts = event.maxPhotoPostsPerGuest ?? 5;
          setRemainingPhotoPosts(Math.max(0, currentMaxPhotoPosts - photoPostCount));
        } else {
          // Use the current event value
          const currentMaxPhotoPosts = event.maxPhotoPostsPerGuest ?? 5;
          setRemainingPhotoPosts(currentMaxPhotoPosts);
        }
      },
      () => {
        // Use the current event value on error
        const currentMaxPhotoPosts = event.maxPhotoPostsPerGuest ?? 5;
        setRemainingPhotoPosts(currentMaxPhotoPosts);
      }
    );

    return () => unsubscribe();
  }, [guestId, eventId, isEventManager, event]);

  return { remainingPhotoPosts, setRemainingPhotoPosts };
};

