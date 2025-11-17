import { useState, useEffect, useRef, startTransition, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { signOut } from 'firebase/auth';
import { QRCodeSVG } from 'qrcode.react';
import {
  doc,
  onSnapshot,
  collection,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';

import { db, auth } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import { EventData, Post } from '@/components/liveFeed/types';
import { formatPostTime } from '@/components/liveFeed/utils';
import GuestOnboarding from '@/components/liveFeed/GuestOnboarding';
import FloatingActionButton from '@/components/liveFeed/FloatingActionButton';
import PostCreationModal from '@/components/liveFeed/PostCreationModal';
import LiveSocialFeed from '@/components/liveFeed/LiveSocialFeed';
import ImageCarousel from '@/components/liveFeed/ImageCarousel';
import LoadingState from '@/components/LoadingState';
import {
  MAX_IMAGE_SIZE,
  getThemeStyles,
  createBaseStyles,
  createEventStyles,
  createCombinedStyles,
} from '@/styles/liveFeed';
import { moderateContent } from '@/utils/profanityFilter';
import { nsfwWorker } from '@/utils/nsfwWorker';
import { initNsfwModel } from '@/utils/nsfwCheck';
import { retryWithBackoff } from '@/utils/retry';
import { performMultipartUpload } from '@/utils/multipartUpload';
import { initializeUploadQueue } from '@/utils/uploadQueue';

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
  const { user, loading: authLoading, profile } = useAuth();

  const [event, setEvent] = useState<EventData | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [guestName, setGuestName] = useState('');
  const [guestId, setGuestId] = useState('');
  const [showGuestOnboarding, setShowGuestOnboarding] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isEventManager, setIsEventManager] = useState(false);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'gallery' | 'camera'>('gallery');
  const [newMessage, setNewMessage] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [remainingPhotoPosts, setRemainingPhotoPosts] = useState(5);
  const [nsfwModelReady, setNsfwModelReady] = useState(false);

  const [likeBusy, setLikeBusy] = useState<Record<string, boolean>>({});
  const [commentBusy, setCommentBusy] = useState<Record<string, boolean>>({});
  const [showQRCode, setShowQRCode] = useState(true);
  const [pageUrl, setPageUrl] = useState('');
  const [qrSize, setQrSize] = useState(120);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadQueueInitialized = useRef(false);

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

  useEffect(() => {
    if (event && user && !user.isAnonymous) {
      setIsEventManager(event.userId === user.uid);
    } else {
      setIsEventManager(false);
    }
  }, [event, user]);

  useEffect(() => {
    if (!authLoading && eventId) {
      const isUserAuthenticated = !!user && !user.isAnonymous && !!profile;

      if (user && !user.isAnonymous && !profile) {
        signOut(auth).catch(() => {});
        return;
      }

      setIsAuthenticated(isUserAuthenticated);

      if (isUserAuthenticated && event && event.userId === user?.uid) {
        setGuestName(profile?.name || '');
        setShowGuestOnboarding(false);
        return;
      }

      if (!isUserAuthenticated) {
        const eventSpecificGuestName = `guestName_${eventId}`;
        const storedGuestName = typeof window !== 'undefined'
          ? localStorage.getItem(eventSpecificGuestName)
          : null;
        if (!storedGuestName) {
          setShowGuestOnboarding(true);
        } else {
          setGuestName(storedGuestName);
          setShowGuestOnboarding(false);
        }
      } else if (profile?.name) {
        setGuestName(profile.name);
        setShowGuestOnboarding(false);
      }
    }
  }, [authLoading, user, profile, eventId, event]);

  const handleGuestOnboardingComplete = (name: string) => {
    setGuestName(name);
    if (eventId) {
      localStorage.setItem(`guestName_${eventId}`, name);
    }
    setShowGuestOnboarding(false);
  };

  useEffect(() => {
    if (isEventManager || !eventId) return;
    const eventSpecificGuestId = `guestId_${eventId}`;
    const storedGuestId = typeof window !== 'undefined'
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
          setRemainingPhotoPosts(Math.max(0, MAX_PHOTO_POSTS - photoPostCount));
        } else {
          setRemainingPhotoPosts(MAX_PHOTO_POSTS);
        }
      },
      () => {
        setRemainingPhotoPosts(MAX_PHOTO_POSTS);
      }
    );

    return () => unsubscribe();
  }, [guestId, eventId, isEventManager, event]);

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

  // Get current page URL for QR code
  useEffect(() => {
    if (typeof window !== 'undefined' && eventId) {
      const currentOrigin = window.location.origin;
      setPageUrl(`${currentOrigin}/live2/${eventId}`);
    }
  }, [eventId]);

  // Fullscreen functionality
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.error('Error toggling fullscreen:', err);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!eventId) return;

    const postsRef = collection(db, 'posts');
    const postsQuery = query(
      postsRef,
      where('eventId', '==', eventId),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc'),
      limit(80)
    );

    const unsubscribe = onSnapshot(
      postsQuery,
      (snapshot) => {
        const fetched: Post[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetched.push({
            id: docSnap.id,
            ...data,
          } as Post);
        });

        fetched.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
          const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
          return bTime - aTime;
        });

        setPosts(fetched);
      },
      (err) => {
        console.error('Error fetching posts:', err);
        setError('Failed to load posts');
      }
    );

    return () => unsubscribe();
  }, [eventId]);

  useEffect(() => {
    if (!uploadQueueInitialized.current && eventId) {
      const uploadFunction = async (
        file: File,
        eventId: string,
        contentType: string,
        onProgress?: (progress: number) => void,
        abortSignal?: AbortSignal
      ): Promise<string> => {
        const MULTIPART_THRESHOLD = 5 * 1024 * 1024;
        if (file.size > MULTIPART_THRESHOLD) {
          return await performMultipartUpload(file, eventId, contentType, onProgress);
        }

        return await retryWithBackoff(async () => {
          const presignRes = await fetch('/api/r2/upload-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contentType, eventId }),
            signal: abortSignal,
          });

          if (!presignRes.ok) {
            const msg = await presignRes.text().catch(() => '');
            throw new Error(`Failed to get R2 upload URL: ${presignRes.status} ${msg}`);
          }

          const { uploadUrl, publicUrl } = await presignRes.json();

          return new Promise<string>((resolve, reject) => {
            const xhr = new XMLHttpRequest();

            if (abortSignal) {
              abortSignal.addEventListener('abort', () => {
                xhr.abort();
                reject(new Error('Upload aborted'));
              });
            }

            xhr.upload.addEventListener('progress', (e) => {
              if (e.lengthComputable && onProgress) {
                onProgress((e.loaded / e.total) * 100);
              }
            });

            xhr.addEventListener('load', () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                resolve(publicUrl);
              } else {
                reject(new Error(`Upload failed with status ${xhr.status}`));
              }
            });

            xhr.addEventListener('error', () => {
              reject(new Error('Network error during upload'));
            });

            xhr.open('PUT', uploadUrl);
            xhr.setRequestHeader('Content-Type', contentType);
            xhr.send(file);
          });
        }, {
          maxRetries: 3,
          initialDelay: 1000,
        });
      };

      initializeUploadQueue(uploadFunction, 2);
      uploadQueueInitialized.current = true;
    }
  }, [eventId]);

  useEffect(() => {
    nsfwWorker.preloadModel();
    const loadModel = async () => {
      try {
        const initialized = await initNsfwModel();
        if (initialized) {
          setNsfwModelReady(true);
        }
      } catch (err) {
        console.warn('NSFW model load failed', err);
      }
    };

    loadModel();

    return () => {
      nsfwWorker.terminate();
      setNsfwModelReady(false);
    };
  }, []);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/bmp'];
      const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));

      const isValidMimeType = allowedTypes.includes(file.type.toLowerCase());
      const isValidExtension = allowedExtensions.includes(fileExtension);

      if (!isValidMimeType || !isValidExtension || file.type.toLowerCase() === 'image/gif') {
        setImageError('ניתן להעלות תמונות סטטיות בלבד (JPG, PNG, WEBP, BMP).');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      const maxBytes = 10 * 1024 * 1024;
      if (file.size > maxBytes) {
        setImageError('קובץ גדול מדי. מקסימום 10MB.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      setIsSending(true);
      setSelectedImage(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          if (img.width > 12000 || img.height > 12000) {
            setImageError('תמונה חורגת מהמגבלה (12000px).');
            setSelectedImage(null);
            setImagePreview(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            setIsSending(false);
            return;
          }
          setImagePreview(dataUrl);
          setIsSending(false);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);

      if (nsfwModelReady) {
        try {
          const nsfwCheckResult = await nsfwWorker.checkImage(file);
          if (nsfwCheckResult.isNSFW) {
            setImageError('נראה שהתמונה מכילה תוכן לא הולם.');
            setSelectedImage(null);
            setImagePreview(null);
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
          }
        } catch (err) {
          console.warn('NSFW check failed', err);
        } finally {
          setIsSending(false);
        }
      } else {
        setIsSending(false);
      }
    }
  };

  const clearSelectedImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (imageError || !selectedImage || !eventId) {
      setImageError(prev => prev || 'יש לבחור תמונה לפני השיתוף.');
      return;
    }

    const senderName = guestName.trim() || profile?.name || '';
    const senderId = guestId || user?.uid || '';

    if (!senderName || !senderId) {
      setModerationError('אנא הזינו שם לפני ההעלאה.');
      return;
    }

    if (!isEventManager && remainingPhotoPosts <= 0) {
      setModerationError('הגעתם למכסת התמונות לאירוע זה.');
      return;
    }

    // Validate caption length (max 50 characters)
    if (newMessage.trim().length > 50) {
      setModerationError('הברכה חייבת להיות עד 50 תווים.');
      return;
    }

    if (event?.profanityFilterEnabled !== false && newMessage.trim()) {
      const messageModeration = moderateContent(newMessage.trim());
      if (!messageModeration.isClean) {
        setModerationError('הטקסט מכיל מילים לא הולמות.');
        return;
      }
    }

    setIsSending(true);
    setUploadProgress(0);
    setUploadStatus(null);

    try {
      const MULTIPART_THRESHOLD = 5 * 1024 * 1024;
      const useMultipart = selectedImage.size > MULTIPART_THRESHOLD;
      let imageUrl: string | null = null;

      if (useMultipart) {
        setUploadStatus('מתחיל העלאה...');
        imageUrl = await performMultipartUpload(
          selectedImage,
          eventId as string,
          selectedImage.type,
          (progress) => setUploadProgress(progress)
        );
      } else {
        setUploadStatus('מתחיל העלאה...');
        imageUrl = await retryWithBackoff(async () => {
          const presignRes = await fetch('/api/r2/upload-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contentType: selectedImage.type, eventId }),
          });

          if (!presignRes.ok) {
            const msg = await presignRes.text().catch(() => '');
            throw new Error(`Failed to get upload URL: ${presignRes.status} ${msg}`);
          }

          const { uploadUrl, publicUrl } = await presignRes.json();

          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();

            xhr.upload.addEventListener('progress', (e) => {
              if (e.lengthComputable) {
                const progress = (e.loaded / e.total) * 100;
                setUploadProgress(progress);
                if (progress < 90) {
                  setUploadStatus(`מעלה... ${Math.round(progress)}%`);
                } else {
                  setUploadStatus('מסיים העלאה...');
                }
              }
            });

            xhr.addEventListener('load', () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
              } else {
                reject(new Error(`Upload failed with status ${xhr.status}`));
              }
            });

            xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
            xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));

            xhr.open('PUT', uploadUrl);
            xhr.setRequestHeader('Content-Type', selectedImage.type);
            xhr.send(selectedImage);
          });

          return publicUrl;
        }, {
          maxRetries: 3,
          initialDelay: 1000,
        });
      }

      const createPostResponse = await fetch('/api/posts/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          guestId: senderId,
          content: newMessage.trim(),
          imageUrl,
          type: 'image',
          guestName: senderName,
          isAuthenticated,
          userId: isAuthenticated ? user?.uid : null,
          uploaderType: 'GUEST',
          uploaderId: isAuthenticated ? user?.uid : null,
        }),
      });

      if (!createPostResponse.ok) {
        const errorData = await createPostResponse.json().catch(() => ({ error: 'Failed to create post' }));
        throw new Error(errorData.error || 'Failed to create post');
      }

      startTransition(() => {
        setNewMessage('');
        clearSelectedImage();
        setModerationError(null);
        setUploadProgress(0);
        setUploadStatus(null);
      });
    } catch (err: any) {
      console.error('Error sending post:', err);
      setModerationError(err.message || 'נכשל בשליחת ההודעה.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmitFromModal = async (e: React.FormEvent) => {
    await handleSendMessage(e);
    if (!moderationError && !imageError) {
      setIsModalOpen(false);
    }
  };

  const openModal = (type: 'gallery' | 'camera') => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const handleLikeToggle = async (postId: string) => {
    if (!guestId) return;

    setLikeBusy((prev) => ({ ...prev, [postId]: true }));

    const currentPost = posts.find((post) => post.id === postId);
    const alreadyLiked = currentPost?.likedBy?.includes(guestId) ?? false;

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

  const normalizeTimestamp = (value: any) => {
    if (!value) return Timestamp.fromMillis(Date.now());
    if (typeof value.toMillis === 'function') return value as Timestamp;
    if (typeof value.seconds === 'number') {
      return Timestamp.fromMillis(
        value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1_000_000)
      );
    }
    if (typeof value._seconds === 'number') {
      return Timestamp.fromMillis(
        value._seconds * 1000 + Math.floor((value._nanoseconds || 0) / 1_000_000)
      );
    }
    return Timestamp.fromMillis(Date.now());
  };

  const handleAddComment = async (postId: string, text: string) => {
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

  const baseStyles = useMemo(() => createBaseStyles(event), [event]);
  const themeStyles = useMemo(() => getThemeStyles(event?.designSettings?.theme), [event]);
  const eventStyles = useMemo(
    () => createEventStyles(event, baseStyles.messageStyle, baseStyles.buttonStyle),
    [event, baseStyles]
  );
  const combinedStyles = useMemo(
    () => createCombinedStyles(baseStyles, themeStyles),
    [baseStyles, themeStyles]
  );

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

  if (error) {
    return (
      <div style={baseStyles.containerStyle}>
        <div style={{ color: 'red', textAlign: 'center', padding: '50px' }}>
          {error}
        </div>
      </div>
    );
  }

  const showUploadFab = !isEventManager && guestName && remainingPhotoPosts > 0;

  return (
    <>
      <Head>
        <title>{event?.name || 'Live Social Feed'}</title>
      </Head>

      {isEventManager ? (
        <>
          {/* QR Code Display */}
          {pageUrl && isAuthenticated && (
            <>
              <div className={`${styles.qrCodeContainer} ${!showQRCode ? styles.hidden : ''}`}>
                <QRCodeSVG value={pageUrl} size={qrSize} />
              </div>
              <button 
                className={`${styles.qrToggleButton} ${showQRCode ? styles.expanded : ''}`}
                onClick={() => setShowQRCode(!showQRCode)}
                aria-label={showQRCode ? "Hide QR Code" : "Show QR Code"}
              >
                {showQRCode ? '←' : '→'}
              </button>

              {/* Fullscreen Toggle Button */}
              <button 
                className={styles.fullscreenButton}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? '✕' : '⛶'}
              </button>
            </>
          )}
          <div className={styles.managerView}>
            <ImageCarousel
              imagePosts={posts.filter((post) => post.type === 'image' && post.imageUrl)}
              formatPostTime={formatPostTime}
              eventStyles={eventStyles}
              themeStyles={themeStyles}
              imageTransitionSpeed={event?.imageTransitionSpeed ?? 3000}
              showCaptionOverlay
              showLikeCount
              isFullWidth
            />
          </div>
        </>
      ) : (
        <div className={styles.socialPage}>
          <div className={styles.socialInner}>
            <div className={styles.guestFeedHeader}>
              <h1>{event?.name}</h1>
              <p>שדרגו את האירוע עם תמונות וברכות בזמן אמת</p>
            </div>
            <LiveSocialFeed
              posts={posts.filter((post) => post.type === 'image' && post.imageUrl)}
              guestId={guestId}
              guestName={guestName}
              onLike={handleLikeToggle}
              onAddComment={handleAddComment}
              likeBusy={likeBusy}
              commentBusy={commentBusy}
              formatPostTime={formatPostTime}
            />
          </div>
        </div>
      )}

      {showUploadFab && (
        <div className={styles.fabContainer}>
          <FloatingActionButton
            onGalleryUpload={() => openModal('gallery')}
            onCameraCapture={() => openModal('camera')}
            primaryColor="#f4066b"
            galleryUploadDisabled={event?.galleryUploadDisabled === false ? false : true}
          />
        </div>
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
      />
    </>
  );
};

export default LiveSocialFeedPage;

