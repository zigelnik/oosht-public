/**
 * Guest View Component
 * Renders the mobile view for guests with social feed and FAB
 */

import React from 'react';
import { LiveSocialFeed, FloatingActionButton } from '@/features/live-feed/components/mobile';
import { EventData, Post, formatPostTime } from '@/features/live-feed';

interface GuestViewProps {
  posts: Post[];
  guestId: string;
  onLike: (postId: string) => Promise<void>;
  onAddComment: (postId: string, text: string, parentCommentId?: string) => Promise<void>;
  likeBusy: Record<string, boolean>;
  commentBusy: Record<string, boolean>;
  event: EventData | null;
  guestName: string;
  isEventManager: boolean;
  onOpenModal: (type: 'gallery' | 'camera') => void;
  isLocked: boolean;
  styles: {
    fabContainer: string;
  };
}

export const GuestView: React.FC<GuestViewProps> = ({
  posts,
  guestId,
  onLike,
  onAddComment,
  likeBusy,
  commentBusy,
  event,
  guestName,
  isEventManager,
  onOpenModal,
  isLocked,
  styles,
}) => {
  const imagePosts = posts.filter((post) => post.type === 'image' && post.imageUrl);
  const showUploadFab = !isEventManager && guestName;

  return (
    <>
      <LiveSocialFeed
        posts={imagePosts}
        guestId={guestId}
        onLike={onLike}
        onAddComment={onAddComment}
        likeBusy={likeBusy}
        commentBusy={commentBusy}
        formatPostTime={formatPostTime}
        event={event}
      />
      {showUploadFab && (
        <div className={styles.fabContainer}>
          <FloatingActionButton
            onGalleryUpload={() => onOpenModal('gallery')}
            onCameraCapture={() => onOpenModal('camera')}
            primaryColor="#f4066b"
            galleryUploadDisabled={event?.galleryUploadDisabled === false ? false : true}
            disabled={isLocked}
          />
        </div>
      )}
    </>
  );
};

