/**
 * Moderation Tab Component
 * 
 * This component provides functionality for event managers to moderate posts.
 * It includes:
 * - A toggle to enable/disable image upload approval requirements
 * - A toggle to disable comments on images
 * - A real-time list of ALL pending posts (vendor and guest) awaiting approval
 * - Functions to approve or reject posts with thumbnails
 * 
 * Note: Uses Firestore real-time listeners to automatically update when new posts are pending
 */

import React, { useState, useEffect } from 'react';
import { collection, query, where, doc, updateDoc, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { EventData, Post } from '@/features/live-feed';
import { useAuth } from '@/hooks/useAuth';
import { ModerationToggles } from './components/ModerationToggles';
import { GuestLimitsSection } from './components/GuestLimitsSection';
import { TransitionSpeedSection } from './components/TransitionSpeedSection';
import { PendingPostsList } from './components/PendingPostsList';
import { RejectModal } from './components/RejectModal';
import { containerStyle } from './styles';

interface ModerateTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
}

const ModerateTab: React.FC<ModerateTabProps> = ({ event, isEditing, formData, handleInputChange }) => {
  const { user } = useAuth();
  const [pendingPosts, setPendingPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [postToReject, setPostToReject] = useState<Post | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);

  // Toggle handlers
  const handleToggleImageCommentsDisabled = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    handleInputChange({
      target: {
        name: 'imageCommentsDisabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { imageCommentsDisabled: checked });
      }
    } catch (err) {
      // console.error('Error updating image comments disabled setting:', err);
    }
  };

  const handleToggleImageModeration = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    handleInputChange({
      target: {
        name: 'imageModerationEnabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { imageModerationEnabled: checked });
      }
    } catch (err) {
      // console.error('Error updating image moderation setting:', err);
    }
  };

  const handleToggleProfanityFilter = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    handleInputChange({
      target: {
        name: 'profanityFilterEnabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { profanityFilterEnabled: checked });
      }
    } catch (err) {
      // console.error('Error updating profanity filter setting:', err);
    }
  };

  const handleToggleVendorModeration = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    handleInputChange({
      target: {
        name: 'vendorModerationEnabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { vendorModerationEnabled: checked });
      }
    } catch (err) {
      // console.error('Error updating vendor moderation setting:', err);
    }
  };

  const handleToggleGalleryUploadDisabled = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    handleInputChange({
      target: {
        name: 'galleryUploadDisabled',
        value: checked,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);
    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { galleryUploadDisabled: checked });
      }
    } catch (err) {
      // console.error('Error updating gallery upload disabled setting:', err);
    }
  };

  // Set up real-time listener for pending posts
  useEffect(() => {
    if (!event?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const postsRef = collection(db, 'posts');
      const pendingPostsQuery = query(
        postsRef,
        where('eventId', '==', event.id),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );

      const unsubscribe = onSnapshot(
        pendingPostsQuery,
        (snapshot) => {
          const fetchedPosts: Post[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            fetchedPosts.push({
              id: doc.id,
              ...data
            } as Post);
          });
          setPendingPosts(fetchedPosts);
          setIsLoading(false);
        },
        (err) => {
          // console.error('Error fetching pending posts:', err);
          setError('Failed to load pending posts');
          setIsLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err: any) {
      // console.error('Error setting up pending posts listener:', err);
      setError(err.message || 'Failed to load pending posts');
      setIsLoading(false);
    }
  }, [event?.id]);

  // Handle approving a post
  const handleApprovePost = async (postId: string) => {
    if (!user?.uid) return;

    setProcessing(postId);
    setError(null);
    try {
      const response = await fetch('/api/posts/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          status: 'approved',
          userId: user.uid
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to approve post');
      }
    } catch (err: any) {
      // console.error('Error approving post:', err);
      setError(err.message || 'Failed to approve post');
    } finally {
      setProcessing(null);
    }
  };

  // Handle rejecting a post - opens modal
  const handleRejectPost = (post: Post) => {
    setPostToReject(post);
  };

  // Confirm rejection and perform the action
  const confirmReject = async () => {
    if (!postToReject || !user?.uid) return;

    setIsRejecting(true);
    setProcessing(postToReject.id);
    setError(null);
    try {
      const response = await fetch('/api/posts/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: postToReject.id,
          status: 'rejected',
          userId: user.uid
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to reject post');
      }

      setPostToReject(null);
    } catch (err: any) {
      // console.error('Error rejecting post:', err);
      setError(err.message || 'Failed to reject post');
    } finally {
      setIsRejecting(false);
      setProcessing(null);
    }
  };

  // Cancel rejection
  const cancelReject = () => {
    setPostToReject(null);
  };

  // Derived state
  const imageModerationEnabled = formData?.imageModerationEnabled ?? event?.imageModerationEnabled ?? false;
  const vendorModerationEnabled = formData?.vendorModerationEnabled ?? event?.vendorModerationEnabled ?? true;
  const maxPhotoPostsPerGuest = formData?.maxPhotoPostsPerGuest ?? event?.maxPhotoPostsPerGuest ?? 5;
  const imageTransitionSpeed = formData?.imageTransitionSpeed ?? event?.imageTransitionSpeed ?? 2000;
  const profanityFilterEnabled = formData?.profanityFilterEnabled ?? event?.profanityFilterEnabled ?? true;
  const galleryUploadDisabled = formData?.galleryUploadDisabled ?? event?.galleryUploadDisabled ?? true;
  const imageCommentsDisabled = formData?.imageCommentsDisabled ?? event?.imageCommentsDisabled ?? false;

  // Handle limit changes
  const handleLimitChange = async (field: 'maxPhotoPostsPerGuest', value: number) => {
    const numValue = Math.max(0, Math.min(100, Math.floor(value)));

    handleInputChange({
      target: {
        name: field,
        value: numValue,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { [field]: numValue });
      }
    } catch (err) {
      // console.error(`Error updating ${field}:`, err);
    }
  };

  // Handle transition speed change
  const handleTransitionSpeedChange = async (value: number) => {
    const numValue = Math.max(500, Math.min(30000, Math.floor(value)));

    handleInputChange({
      target: {
        name: 'imageTransitionSpeed',
        value: numValue,
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>);

    try {
      if (event?.id) {
        const eventRef = doc(db, 'events', event.id);
        await updateDoc(eventRef, { imageTransitionSpeed: numValue });
      }
    } catch (err) {
      // console.error('Error updating imageTransitionSpeed:', err);
    }
  };

  return (
    <div style={containerStyle}>
      <ModerationToggles
        imageModerationEnabled={imageModerationEnabled}
        profanityFilterEnabled={profanityFilterEnabled}
        vendorModerationEnabled={vendorModerationEnabled}
        galleryUploadDisabled={galleryUploadDisabled}
        imageCommentsDisabled={imageCommentsDisabled}
        onToggleImageModeration={handleToggleImageModeration}
        onToggleProfanityFilter={handleToggleProfanityFilter}
        onToggleVendorModeration={handleToggleVendorModeration}
        onToggleGalleryUploadDisabled={handleToggleGalleryUploadDisabled}
        onToggleImageCommentsDisabled={handleToggleImageCommentsDisabled}
      />
      <GuestLimitsSection
        maxPhotoPostsPerGuest={maxPhotoPostsPerGuest}
        onLimitChange={handleLimitChange}
      />
      <TransitionSpeedSection
        imageTransitionSpeed={imageTransitionSpeed}
        onTransitionSpeedChange={handleTransitionSpeedChange}
      />
      <PendingPostsList
        pendingPosts={pendingPosts}
        isLoading={isLoading}
        error={error}
        processing={processing}
        onApprove={handleApprovePost}
        onReject={handleRejectPost}
      />
      <RejectModal
        post={postToReject}
        isRejecting={isRejecting}
        onConfirm={confirmReject}
        onCancel={cancelReject}
      />
    </div>
  );
};

export default ModerateTab;
