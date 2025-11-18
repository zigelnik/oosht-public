import { useState, useEffect, useRef, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import { EventData, Post, formatPostTime } from '@/features/live-feed';
import { GuestOnboarding, PostCreationModal, GuestView } from '@/features/live-feed/components/mobile';
import { ManagerView, VendorCarousel } from '@/features/live-feed/components/desktop';
import { LoadingState } from '@/features/ui';
import {
  MAX_IMAGE_SIZE,
  getThemeStyles,
  createBaseStyles,
  createEventStyles,
  createCombinedStyles,
} from '@/styles/liveFeed';
import { useLiveFeedEvent } from '@/hooks/useLiveFeedEvent';
import { useLiveFeedPosts } from '@/hooks/useLiveFeedPosts';
import { useGuestIdentity } from '@/hooks/useGuestIdentity';
import { useRemainingPhotoPosts } from '@/hooks/useRemainingPhotoPosts';
import { usePostInteractions } from '@/hooks/usePostInteractions';
import { useImageUpload } from '@/hooks/useImageUpload';
import { isEventLocked } from '@/utils/eventLock';

import styles from '../live/[eventId].module.css';

export const dynamic = 'force-dynamic';

export async function getServerSideProps() {
  return {
    props: {},
  };
}

const LiveSocialFeedPage = () => {
  const router = useRouter();
  const { eventId, legacy } = router.query;
  const fallbackTriggered = useRef(false);
  const { loading: authLoading } = useAuth();

  // Custom hooks for data fetching and state management
  const { event, isLoading: eventLoading, error: eventError } = useLiveFeedEvent(eventId);
  const { posts, setPosts, isLoading: postsLoading, error: postsError } = useLiveFeedPosts(eventId);
  const {
    guestId,
    guestName,
    showGuestOnboarding,
    handleGuestOnboardingComplete,
    isAuthenticated,
    isEventManager,
  } = useGuestIdentity(eventId, event, authLoading);
  const { remainingPhotoPosts, setRemainingPhotoPosts } = useRemainingPhotoPosts(
    guestId,
    eventId,
    isEventManager,
    event
  );

  // State for modal and moderation
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'gallery' | 'camera'>('gallery');
  const [newMessage, setNewMessage] = useState('');
  const [moderationError, setModerationError] = useState<string | null>(null);

  // Post interactions hook
  const { handleLikeToggle, handleAddComment, likeBusy, commentBusy } = usePostInteractions(
    guestId,
    guestName,
    posts,
    setPosts,
    event,
    setModerationError
  );

  // Image upload hook
  const {
    selectedImage,
    imagePreview,
    imageError,
    isSending,
    uploadProgress,
    uploadStatus,
    handleImageSelect,
    clearSelectedImage,
    handleSendMessage,
    handleCancelUpload,
    fileInputRef,
  } = useImageUpload({
    eventId,
    event,
    guestId,
    guestName,
    isAuthenticated,
    isEventManager,
    remainingPhotoPosts,
    setRemainingPhotoPosts,
    setModerationError,
  });

  // Handle legacy feed fallback
  useEffect(() => {
    if (!router.isReady || fallbackTriggered.current) return;
    if (legacy === '1' && eventId) {
      fallbackTriggered.current = true;
      router.replace(`/live/${eventId}`);
    }
  }, [legacy, router, eventId]);

  useEffect(() => {
    if (!event || !router.isReady || fallbackTriggered.current) return;
    if (event.useLegacyFeed && eventId) {
      fallbackTriggered.current = true;
      router.replace(`/live/${eventId}`);
    }
  }, [event, router, eventId]);

  // Memoized styles
  const baseStyles = useMemo(() => createBaseStyles(event), [event]);
  const themeStyles = useMemo(() => getThemeStyles(event?.designSettings?.theme), [event]);
  const eventStyles = useMemo(
    () => createEventStyles(event, baseStyles.messageStyle, baseStyles.buttonStyle),
    [event, baseStyles]
  );
  const combinedStyles = useMemo(() => createCombinedStyles(baseStyles, themeStyles), [baseStyles, themeStyles]);

  // Modal handlers
  const openModal = (type: 'gallery' | 'camera') => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const handleSubmitFromModal = async (e: React.FormEvent) => {
    await handleSendMessage(e, newMessage, setNewMessage);
    if (!moderationError && !imageError) {
      setIsModalOpen(false);
    }
  };

  const isLoading = eventLoading || postsLoading;
  const error = eventError || postsError;

  // Calculate lock status (only for non-managers)
  const isLocked = !isEventManager && isEventLocked(event);

  // Show guest onboarding
  if (!isEventManager && showGuestOnboarding && !authLoading && !isLoading && event) {
    return (
      <>
        <Head>
          <title>{event?.name || 'Live Social Feed'}</title>
        </Head>
        <GuestOnboarding
          eventName={event.name}
          eventType={event.type}
          onComplete={handleGuestOnboardingComplete}
          eventStyles={createEventStyles(event, createBaseStyles(event).messageStyle, createBaseStyles(event).buttonStyle)}
          combinedStyles={createCombinedStyles(createBaseStyles(event), getThemeStyles(event?.designSettings?.theme))}
          backgroundImage={event?.designSettings?.bgImgUrl}
          maxTextPostsPerGuest={event.maxTextPostsPerGuest ?? 5}
          maxPhotoPostsPerGuest={event.maxPhotoPostsPerGuest ?? 5}
        />
      </>
    );
  }

  // Loading state
  if (isLoading || authLoading) {
    return (
      <>
        <Head>
          <title>Oosht!</title>
        </Head>
        <LoadingState srText="Loading event details…" />
      </>
    );
  }

  // Error state
  if (error) {
    return (
      <div style={baseStyles.containerStyle}>
        <div style={{ color: 'red', textAlign: 'center', padding: '50px' }}>{error}</div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{event?.name || 'Live Social Feed'}</title>
      </Head>

      {isEventManager ? (
        <>
          <ManagerView
            event={event}
            posts={posts}
            eventStyles={eventStyles}
            themeStyles={themeStyles}
            eventId={eventId}
            isAuthenticated={isAuthenticated}
            styles={{
              qrCodeContainer: styles.qrCodeContainer,
              hidden: styles.hidden,
              sizeControls: styles.sizeControls,
              sizeButton: styles.sizeButton,
              qrToggleButton: styles.qrToggleButton,
              expanded: styles.expanded,
              fullscreenButton: styles.fullscreenButton,
              managerView: styles.managerView,
            }}
          />
          <VendorCarousel
            vendorLogos={event?.vendorLogos || []}
            enabled={event?.vendorCarouselEnabled || false}
          />
        </>
      ) : (
        <GuestView
          posts={posts}
          guestId={guestId}
          onLike={handleLikeToggle}
          onAddComment={handleAddComment}
          likeBusy={likeBusy}
          commentBusy={commentBusy}
          event={event}
          guestName={guestName}
          isEventManager={isEventManager}
          onOpenModal={openModal}
          isLocked={isLocked}
          styles={{
            fabContainer: styles.fabContainer,
          }}
        />
      )}

      <PostCreationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitFromModal}
        guestName={guestName}
        newMessage={newMessage}
        setNewMessage={setNewMessage}
        selectedImage={selectedImage}
        handleImageSelect={handleImageSelect}
        clearSelectedImage={clearSelectedImage}
        imagePreview={imagePreview}
        isSending={isSending}
        moderationError={moderationError}
        imageError={imageError}
        fileInputRef={fileInputRef}
        eventStyles={eventStyles}
        combinedStyles={combinedStyles}
        MAX_IMAGE_SIZE={MAX_IMAGE_SIZE}
        remainingPhotoPosts={remainingPhotoPosts}
        isAuthenticated={isAuthenticated}
        uploadProgress={uploadProgress}
        uploadStatus={uploadStatus}
        modalType={modalType}
        showCaptionInput
        onCancelUpload={handleCancelUpload}
      />
    </>
  );
};

export default LiveSocialFeedPage;
