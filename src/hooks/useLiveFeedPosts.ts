/**
 * Hook for fetching and managing posts with incremental updates
 * Uses docChanges() pattern for efficient real-time updates (like live/[eventId].tsx)
 */

import { useState, useEffect, startTransition } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Post } from '@/features/live-feed';

export const useLiveFeedPosts = (eventId: string | string[] | undefined) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;

    try {
      const postsRef = collection(db, 'posts');
      const postsQuery = query(
        postsRef,
        where('eventId', '==', eventId),
        where('status', '==', 'approved'),
        orderBy('createdAt', 'desc'),
        limit(80)
      );

      // Set up real-time listener with incremental updates using docChanges()
      let isInitialLoad = true;

      const unsubscribe = onSnapshot(
        postsQuery,
        { includeMetadataChanges: false },
        (snapshot) => {
          // Process changes incrementally instead of rebuilding entire array
          const changes = snapshot.docChanges();

          if (isInitialLoad) {
            // Initial load: build array from all documents
            const fetchedPosts: Post[] = [];
            snapshot.forEach((docSnap) => {
              const data = docSnap.data();
              fetchedPosts.push({
                id: docSnap.id,
                ...data,
              } as Post);
            });

            // Sort by createdAt descending
            fetchedPosts.sort((a, b) => {
              const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
              const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
              return bTime - aTime;
            });

            setPosts(fetchedPosts);
            setIsLoading(false);
            isInitialLoad = false;
          } else {
            // Incremental updates: process only changed documents
            startTransition(() => {
              setPosts((prevPosts) => {
                const postsMap = new Map(prevPosts.map((post) => [post.id, post]));

                changes.forEach((change) => {
                  if (change.type === 'added') {
                    const data = change.doc.data();
                    postsMap.set(change.doc.id, {
                      id: change.doc.id,
                      ...data,
                    } as Post);
                  } else if (change.type === 'removed') {
                    postsMap.delete(change.doc.id);
                  } else if (change.type === 'modified') {
                    const data = change.doc.data();
                    postsMap.set(change.doc.id, {
                      id: change.doc.id,
                      ...data,
                    } as Post);
                  }
                });

                // Convert back to array and sort by createdAt descending
                const updatedPosts = Array.from(postsMap.values());
                updatedPosts.sort((a, b) => {
                  const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
                  const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
                  return bTime - aTime;
                });

                return updatedPosts;
              });
            });
          }
        },
        (err) => {
          console.error('Error fetching posts:', err);
          setError('Failed to load posts');
          setIsLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.error('Error in posts effect:', err);
      setError('Failed to load posts');
      setIsLoading(false);
    }
  }, [eventId]);

  return { posts, setPosts, isLoading, error };
};

