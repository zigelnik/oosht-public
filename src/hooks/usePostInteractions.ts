/**
 * Hook for handling post interactions (likes and comments)
 * Uses optimistic updates for better UX
 */

import { useState, startTransition } from 'react';
import { Post, EventData } from '@/features/live-feed';
import { moderateContent } from '@/utils/profanityFilter';
import { normalizeTimestamp } from '@/utils/timestampUtils';

export const usePostInteractions = (
  guestId: string,
  guestName: string,
  posts: Post[],
  setPosts: React.Dispatch<React.SetStateAction<Post[]>>,
  event: EventData | null,
  setModerationError: (error: string | null) => void
) => {
  const [likeBusy, setLikeBusy] = useState<Record<string, boolean>>({});
  const [commentBusy, setCommentBusy] = useState<Record<string, boolean>>({});

  const handleLikeToggle = async (postId: string) => {
    if (!guestId) return;

    setLikeBusy((prev) => ({ ...prev, [postId]: true }));

    const currentPost = posts.find((post) => post.id === postId);
    const alreadyLiked = currentPost?.likedBy?.includes(guestId) ?? false;

    // Optimistic update
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const likedBy = alreadyLiked
          ? (post.likedBy || []).filter((id) => id !== guestId)
          : [...(post.likedBy || []), guestId];
        const likesCount = Math.max(0, (post.likesCount || 0) + (alreadyLiked ? -1 : 1));
        return { ...post, likedBy, likesCount };
      })
    );

    try {
      const res = await fetch('/api/posts/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, guestId }),
      });

      if (!res.ok) {
        throw new Error('Failed to toggle like');
      }
    } catch (err) {
      console.error('Like failed:', err);
      // Revert optimistic update on error
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          const likedBy = alreadyLiked
            ? [...(post.likedBy || []), guestId]
            : (post.likedBy || []).filter((id) => id !== guestId);
          const likesCount = Math.max(0, (post.likesCount || 0) + (alreadyLiked ? 1 : -1));
          return { ...post, likedBy, likesCount };
        })
      );
    } finally {
      setLikeBusy((prev) => {
        const updated = { ...prev };
        delete updated[postId];
        return updated;
      });
    }
  };

  const handleAddComment = async (postId: string, text: string, parentCommentId?: string) => {
    // Prevent comments if disabled
    if (event?.imageCommentsDisabled) {
      return;
    }
    if (!guestId || !guestName) {
      setModerationError('אנא הזינו שם לפני כתיבת תגובה.');
      return;
    }

    if (event?.profanityFilterEnabled !== false) {
      const moderation = moderateContent(text);
      if (!moderation.isClean) {
        setModerationError('התגובה מכילה תוכן לא הולם.');
        return;
      }
    }

    setCommentBusy((prev) => ({ ...prev, [postId]: true }));

    try {
      const res = await fetch('/api/posts/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          guestId,
          guestName,
          text,
          parentCommentId,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.comment) {
        throw new Error(data?.error || 'Failed to add comment');
      }

      const comment = data.comment;

      startTransition(() => {
        setPosts((prev) =>
          prev.map((post) => {
            if (post.id !== postId) return post;
            const existing = post.comments || [];
            const hasComment = existing.some((c) => c.id === comment.id);
            if (hasComment) return post;
            return {
              ...post,
              comments: [
                ...existing,
                {
                  ...comment,
                  createdAt: normalizeTimestamp(comment.createdAt),
                },
              ],
            };
          })
        );
      });
    } catch (err: any) {
      console.error('Add comment failed:', err);
      setModerationError(err.message || 'נכשל בהוספת תגובה.');
    } finally {
      setCommentBusy((prev) => {
        const updated = { ...prev };
        delete updated[postId];
        return updated;
      });
    }
  };

  return {
    handleLikeToggle,
    handleAddComment,
    likeBusy,
    commentBusy,
  };
};

