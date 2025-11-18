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
import { EventData, Post, formatPostTime } from '@/features/live-feed';
import { LiveSocialFeed, GuestOnboarding, FloatingActionButton, PostCreationModal } from '@/features/live-feed/components/mobile';
import { ImageCarousel } from '@/features/live-feed/components/desktop';
import { LoadingState } from '@/features/ui';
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
import { performMultipartUpload, initiateMultipartUpload, uploadAllParts, completeMultipartUpload, abortMultipartUpload } from '@/utils/multipartUpload';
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
  const activeUploadXHR = useRef<XMLHttpRequest | null>(null);
  const activeMultipartAbortController = useRef<AbortController | null>(null);
  const activeMultipartUploadId = useRef<{ uploadId: string; objectKey: string } | null>(null);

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

  // Initialize upload queue
  useEffect(() => {
    if (!uploadQueueInitialized.current && eventId) {
      // Initialize upload queue with upload function
      const uploadFunction = async (
        file: File,
        eventId: string,
        contentType: string,
        onProgress?: (progress: number) => void,
        abortSignal?: AbortSignal
      ): Promise<string> => {
        const MULTIPART_THRESHOLD = 5 * 1024 * 1024; // 5MB
        
        // Use multipart for files > 5MB
        if (file.size > MULTIPART_THRESHOLD) {
          return await performMultipartUpload(file, eventId, contentType, onProgress);
        } else {
          // Use single PUT for smaller files
          return await retryWithBackoff(async () => {
            // Request presigned URL with retry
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
            
            // Upload with progress tracking using XMLHttpRequest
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
            retryable: (error) => {
              // Retry on network errors and 5xx errors
              if (error.message?.includes('Network') || error.message?.includes('Failed to fetch')) {
                return true;
              }
              if (error.status >= 500) {
                return true;
              }
              return false;
            },
          });
        }
      };
      
      initializeUploadQueue(uploadFunction, 2); // Max 2 concurrent uploads
      uploadQueueInitialized.current = true;
    }
  }, [eventId]);

  // Initialize NSFW detection model during idle time
  useEffect(() => {
    // Preload model during idle periods to avoid blocking initial render
    nsfwWorker.preloadModel();
    
    // Also try immediate load (non-blocking)
    const loadNsfwModel = async () => {
      try {
        // Add a global error handler for TensorFlow errors during page load
        const originalConsoleError = console.error;
        const suppressedErrors = [
          'Cannot read properties of undefined (reading',
          'producer',
          'Failed to compile fragment shader',
          'WebGL warning',
          'tensorflow',
          'model loading failed'
        ];
        
        console.error = function(...args) {
          // Convert args to string for easier matching
          const errorString = args.join(' ');
          
          // Check if this is an error we want to suppress
          if (suppressedErrors.some(errText => errorString.includes(errText))) {
            // Just log a simplified version to the console
            console.warn('Suppressed TensorFlow error');
            return;
          }
          
          // Pass through other errors normally
          originalConsoleError.apply(console, args);
        };
        
        // Attempt to load the model with the enhanced error suppression
        const modelInitialized = await initNsfwModel();
        
        // Restore original error handler
        console.error = originalConsoleError;
        
        if (modelInitialized) {
          setNsfwModelReady(true);
        }
      } catch (err) {
        // Silently fail - model will load on first use
      }
    };
    
    // Load model asynchronously without blocking
    loadNsfwModel().catch(() => {
      // Silently fail - model will load on first use
    });

    // Cleanup function that runs when component unmounts
    return () => {
      nsfwWorker.terminate();
      setNsfwModelReady(false);
    };
  }, []);

  // Handle file selection
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    
    // Check limit BEFORE allowing image selection
    if (!isEventManager && remainingPhotoPosts <= 0) {
      setImageError('הגעת למגבלת התמונות המותרות.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }
    
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Allowed image MIME types (static images only - no GIFs or videos)
      const allowedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/bmp'
      ];
      
      // Allowed file extensions (static images only)
      const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
      
      // Check file type - must be a static image format
      const isValidMimeType = allowedTypes.includes(file.type.toLowerCase());
      const isValidExtension = allowedExtensions.includes(fileExtension);
      
      // Reject if MIME type is invalid or if it's a GIF/video
      if (!isValidMimeType || file.type.toLowerCase() === 'image/gif' || file.type.startsWith('video/')) {
        setImageError('.רק קבצי תמונה סטטיים מותרים (JPG, PNG, WEBP, BMP). קבצי GIF וסרטונים אינם נתמכים.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      
      // Additional check: reject files with GIF/video extensions even if MIME type is wrong
      const rejectedExtensions = ['.gif', '.mp4', '.mov', '.avi', '.webm', '.mkv', '.flv'];
      if (rejectedExtensions.includes(fileExtension)) {
        setImageError('Only static image files are allowed (JPG, PNG, WEBP, BMP). GIFs and videos are not supported.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      
      // Cloudflare Images limit: 10 MiB via API
      const maxBytes = 10 * 1024 * 1024;
      if (file.size > maxBytes) {
        setImageError('Image too large. Max 10 MiB for uploads.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      
      // Set loading state first, so the UI is responsive
      setIsSending(true);
      
      // Set the image for preview regardless of NSFW status
      // This provides better UX while checks are happening
      setSelectedImage(file);
      
      // Create preview & dimension validation (<= 12,000 px per side)
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          if (img.width > 12000 || img.height > 12000) {
            setImageError('Image dimensions exceed 12,000px in width or height.');
            setSelectedImage(null);
            setImagePreview(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
          }
          setImagePreview(dataUrl);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
      
      // Always run NSFW check - it will wait for model to be ready
      try {
        // Use worker-based check (falls back to main thread if needed)
        // This will wait for the model to be ready (up to 2 seconds)
        const nsfwCheckResult = await nsfwWorker.checkImage(file);
        
        if (nsfwCheckResult.isNSFW) {
          setImageError('נראה שהתמונה הזו מכילה תוכן לא הולם ולא ניתן להעלות אותה.');
          setSelectedImage(null);
          setImagePreview(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          setIsSending(false);
          return;
        } else if (nsfwCheckResult.error) {
          // If model isn't ready after waiting, BLOCK the upload for safety
          // This ensures we don't allow uploads when NSFW detection is unavailable
          if (nsfwCheckResult.error.includes('not ready')) {
            setImageError('מערכת בדיקת התוכן לא מוכנה. אנא נסה שוב בעוד כמה רגעים.');
            setSelectedImage(null);
            setImagePreview(null);
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
            setIsSending(false);
            return;
          }
          // For other errors, block upload for safety
          setImageError('לא ניתן לבדוק את התמונה. אנא נסה תמונה אחרת.');
          setSelectedImage(null);
          setImagePreview(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          setIsSending(false);
          return;
        }
      } catch (err) {
        // Block upload if check fails - safety first
        setImageError('שגיאה בבדיקת התמונה. אנא נסה שוב.');
        setSelectedImage(null);
        setImagePreview(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setIsSending(false);
        return;
      } finally {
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

  // Handle sending a new post
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent upload if there's an image error (NSFW detected or other validation errors)
    if (imageError) {
      return;
    }
    
    // Also prevent upload if selectedImage was cleared due to NSFW detection
    // Check if fileInputRef has a file but selectedImage is null (indicates NSFW cleared it)
    if (!selectedImage && fileInputRef.current?.files && fileInputRef.current.files.length > 0) {
      setImageError('נראה שהתמונה הזו מכילה תוכן לא הולם ולא ניתן להעלות אותה.');
      return;
    }
    
    setModerationError(null);
    // Don't clear imageError here - we check it above and want to preserve NSFW errors
    
    // For guests (both authenticated and non-authenticated), use guestId for tracking
    // For event managers, this won't be called since they can't post
    const senderName = isAuthenticated && profile?.name ? profile.name : guestName;
    const senderId = guestId; // Use guestId for all guests (set to UID for authenticated guests, UUID for non-authenticated)
    
    // Validate that we have content (text or image) and sender info
    if (!eventId || (!newMessage.trim() && !selectedImage) || !senderName.trim() || !senderId) {
      return;
    }
    
    // Client-side quota check for UX (server will enforce)
    if (!isEventManager && selectedImage && remainingPhotoPosts <= 0) {
      setModerationError('הגעת למגבלת התמונות המותרות.');
      return;
    }
    
    // Validate caption length (max 50 characters)
    if (newMessage.trim().length > 50) {
      setModerationError('הברכה חייבת להיות עד 50 תווים.');
      return;
    }
    
    // Check for profanity in the message and sender name (only if profanity filter is enabled)
    if (event?.profanityFilterEnabled !== false && newMessage.trim()) {
      const messageModeration = moderateContent(newMessage.trim());
      if (!messageModeration.isClean) {
        setModerationError('Your message contains inappropriate content. Please revise and try again.');
        return;
      }
    }
    
    if (event?.profanityFilterEnabled !== false) {
      const nameModeration = moderateContent(senderName.trim());
      if (!nameModeration.isClean) {
        setModerationError('Your name contains inappropriate content. Please change your name and try again.');
        return;
      }
    }
    
    setIsSending(true);
    setUploadProgress(0);
    setUploadStatus(null);
    
    try {
      let postType = 'text';
      let imageUrl: string | null = null;
      
      // If we have an image, upload via Cloudflare R2
      if (selectedImage) {
        try {
          postType = 'image';
          
          // Determine if we should use multipart upload (>5MB)
          const MULTIPART_THRESHOLD = 5 * 1024 * 1024; // 5MB
          const useMultipart = selectedImage.size > MULTIPART_THRESHOLD;
          
          if (useMultipart) {
            // Use multipart upload for large files
            setUploadStatus('מתחיל העלאה...');
            // Create abort controller for multipart upload
            const abortController = new AbortController();
            activeMultipartAbortController.current = abortController;
            
            imageUrl = await retryWithBackoff(
              async () => {
                // Check if cancelled before starting
                if (abortController.signal.aborted) {
                  throw new Error('Upload aborted');
                }
                
                // Initiate multipart upload and track uploadId/objectKey
                setUploadProgress(5);
                const initResponse = await initiateMultipartUpload(
                  selectedImage,
                  eventId as string,
                  selectedImage.type
                );
                
                // Store upload info for cancellation
                activeMultipartUploadId.current = {
                  uploadId: initResponse.uploadId,
                  objectKey: initResponse.objectKey
                };
                
                // Check if cancelled after initiation
                if (abortController.signal.aborted) {
                  await abortMultipartUpload(initResponse.uploadId, initResponse.objectKey);
                  activeMultipartUploadId.current = null;
                  throw new Error('Upload aborted');
                }
                
                try {
                  // Upload all parts
                  setUploadProgress(10);
                  const parts = await uploadAllParts(
                    selectedImage,
                    initResponse.parts,
                    (progress) => {
                      // Check if cancelled during progress
                      if (abortController.signal.aborted) {
                        return;
                      }
                      // Map 10-90% to part upload progress
                      const overallProgress = 10 + (progress * 0.8);
                      setUploadProgress(overallProgress);
                      if (overallProgress < 10) {
                        setUploadStatus('מתחיל העלאה...');
                      } else if (overallProgress < 90) {
                        setUploadStatus(`מעלה... ${Math.round(overallProgress)}%`);
                      } else {
                        setUploadStatus('מסיים העלאה...');
                      }
                    }
                  );
                  
                  // Check if cancelled before completion
                  if (abortController.signal.aborted) {
                    await abortMultipartUpload(initResponse.uploadId, initResponse.objectKey);
                    activeMultipartUploadId.current = null;
                    throw new Error('Upload aborted');
                  }
                  
                  // Complete multipart upload
                  setUploadProgress(90);
                  const completeResponse = await completeMultipartUpload(
                    initResponse.uploadId,
                    initResponse.objectKey,
                    parts
                  );
                  
                  setUploadProgress(100);
                  activeMultipartUploadId.current = null;
                  return completeResponse.publicUrl;
                } catch (error: any) {
                  // Abort on failure (unless already aborted)
                  if (!abortController.signal.aborted && activeMultipartUploadId.current) {
                    await abortMultipartUpload(initResponse.uploadId, initResponse.objectKey);
                  }
                  activeMultipartUploadId.current = null;
                  throw error;
                }
              },
              {
                maxRetries: 3,
                initialDelay: 1000,
                retryable: (error, attempt = 0) => {
                  // Don't retry if aborted
                  if (abortController.signal.aborted) {
                    return false;
                  }
                  const isRetryable = error.message?.includes('Network') || 
                                     error.message?.includes('timeout') ||
                                     error.message?.includes('Failed to');
                  if (isRetryable) {
                    setUploadStatus(`מנסה שוב... (ניסיון ${attempt + 1}/3)`);
                  }
                  return isRetryable;
                },
              }
            );
            
            // Clear abort controller on success
            activeMultipartAbortController.current = null;
            activeMultipartUploadId.current = null;
          } else {
            // Use single PUT for smaller files with retry and progress
            setUploadStatus('מתחיל העלאה...');
            imageUrl = await retryWithBackoff(
              async () => {
                // Request presigned URL with retry
                const presignRes = await retryWithBackoff(
                  async () => {
                    const res = await fetch('/api/r2/upload-url', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ contentType: selectedImage.type, eventId }),
                    });
                    
                    if (!res.ok) {
                      const msg = await res.text().catch(() => '');
                      throw new Error(`Failed to get upload URL: ${res.status} ${msg}`);
                    }
                    
                    return res.json();
                  },
                  {
                    maxRetries: 3,
                    initialDelay: 1000,
                  }
                );
                
                const { uploadUrl, publicUrl } = presignRes;
                
                // Upload with progress tracking using XMLHttpRequest
                return new Promise<string>((resolve, reject) => {
                  const xhr = new XMLHttpRequest();
                  // Store XHR instance for cancellation
                  activeUploadXHR.current = xhr;
                  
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
                    activeUploadXHR.current = null; // Clear on completion
                    if (xhr.status >= 200 && xhr.status < 300) {
                      setUploadProgress(100);
                      setUploadStatus('העלאה הושלמה');
                      resolve(publicUrl);
                    } else {
                      reject(new Error(`Upload failed with status ${xhr.status}`));
                    }
                  });
                  
                  xhr.addEventListener('error', () => {
                    activeUploadXHR.current = null; // Clear on error
                    reject(new Error('Network error during upload'));
                  });
                  
                  xhr.addEventListener('abort', () => {
                    activeUploadXHR.current = null; // Clear on abort
                    reject(new Error('Upload aborted'));
                  });
                  
                  xhr.open('PUT', uploadUrl);
                  xhr.setRequestHeader('Content-Type', selectedImage.type);
                  xhr.send(selectedImage);
                });
              },
              {
                maxRetries: 3,
                initialDelay: 1000,
                retryable: (error, attempt = 0) => {
                  const isRetryable = error.message?.includes('Network') || 
                                     error.message?.includes('timeout') ||
                                     error.message?.includes('Failed to') ||
                                     error.message?.includes('status 5');
                  if (isRetryable) {
                    setUploadStatus(`מנסה שוב... (ניסיון ${attempt + 1}/3)`);
                    setUploadProgress(0);
                  }
                  return isRetryable;
                },
              }
            );
          }
          
          setUploadProgress(100);
          setUploadStatus(null);
          // Clear upload refs on success
          activeUploadXHR.current = null;
          activeMultipartAbortController.current = null;
          activeMultipartUploadId.current = null;
        } catch (err: any) {
          // Clear upload refs on error (unless aborted)
          if (!err.message?.includes('aborted')) {
            activeUploadXHR.current = null;
            activeMultipartAbortController.current = null;
            activeMultipartUploadId.current = null;
          }
          console.error('Error uploading image:', err);
          
          // Categorize errors for user-friendly messages
          let errorMessage = 'נכשל בהעלאת התמונה. אנא נסה שוב.';
          if (err.message?.includes('Network') || err.message?.includes('timeout')) {
            errorMessage = 'שגיאת רשת. אנא בדוק את החיבור ונסה שוב.';
          } else if (err.message?.includes('status 4')) {
            errorMessage = 'שגיאה בהעלאה. אנא נסה שוב.';
          } else if (err.message?.includes('status 5')) {
            errorMessage = 'שגיאת שרת. אנא נסה שוב בעוד כמה רגעים.';
          }
          
          startTransition(() => {
            setImageError(errorMessage);
          });
          setUploadProgress(0);
          setUploadStatus(null);
          setIsSending(false);
          return;
        }
      }
      
      // Determine uploader type and ID
      // TODO: In future, check eventMemberships to determine if user is a VENDOR_UPLOADER
      // For now, authenticated users are treated as guests unless they're vendors
      const uploaderType = isAuthenticated ? 'GUEST' : 'GUEST'; // Will be 'VENDOR_UPLOADER' if user has VENDOR_UPLOADER role
      const uploaderId = isAuthenticated ? user?.uid || null : null;
      
      // Create post via API route with server-side quota validation and batch writes
      const createPostResponse = await retryWithBackoff(
        async () => {
          const res = await fetch('/api/posts/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventId: eventId,
              guestId: senderId,
              content: newMessage.trim(),
              imageUrl: imageUrl,
              type: postType,
              guestName: senderName.trim(),
              isAuthenticated: isAuthenticated,
              userId: isAuthenticated ? user?.uid : null,
              uploaderType: uploaderType,
              uploaderId: uploaderId
            })
          });
          
          if (!res.ok) {
            const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
            const error = new Error(errorData.error || 'Failed to create post');
            (error as any).status = res.status;
            throw error;
          }
          
          return res;
        },
        {
          maxRetries: 2, // Fewer retries for post creation
          initialDelay: 1000,
          retryable: (error: any) => {
            // Only retry on 5xx errors or network errors
            return error.status >= 500 || error.message?.includes('Network') || error.message?.includes('Failed to fetch');
          },
        }
      );
      
      if (!createPostResponse.ok) {
        const errorData = await createPostResponse.json().catch(() => ({ error: 'Unknown error' }));
        
        // Error messages are non-critical updates
        startTransition(() => {
          if (createPostResponse.status === 429) {
            // Quota exceeded
            setModerationError(errorData.error || 'You have reached the maximum number of posts allowed.');
          } else if (createPostResponse.status === 400) {
            // Validation error
            setModerationError(errorData.error || 'Invalid post data. Please check your input.');
          } else {
            // Server error
            setModerationError('Failed to send message. Please try again.');
            console.error('Error creating post:', errorData);
          }
        });
        setIsSending(false);
        return;
      }

      const result = await createPostResponse.json();
      const createdPost = result.post;
      
      // Optimistically update remaining photo posts counter if this was an image post
      // The onSnapshot listener will sync with the server value, but this provides immediate feedback
      if (postType === 'image' && !isEventManager) {
        setRemainingPhotoPosts((prev) => Math.max(0, prev - 1));
      }
      
      // Show notification if post is pending approval (non-critical update)
      if (createdPost.status === 'pending') {
        const moderationMessage = postType === 'image' 
          ? "התמונה נשלחה וממתינה לאישור מהמנהל."
          : "ההודעה נשלחה וממתינה לאישור מהמנהל.";
        startTransition(() => {
          setModerationError(moderationMessage);
          // Wait 3 seconds before clearing the moderation message to ensure it's seen
          setTimeout(() => {
            startTransition(() => setModerationError(null));
          }, 3000);
        });
      }
      
      // Clear input fields (non-critical update)
      startTransition(() => {
        setNewMessage('');
        clearSelectedImage(); // This will also clear imageError
        setUploadProgress(0);
        setUploadStatus(null);
        // Clear upload refs
        activeUploadXHR.current = null;
        activeMultipartAbortController.current = null;
        activeMultipartUploadId.current = null;
      });
      
    } catch (err: any) {
      console.error('Error sending message:', err);
      
      // Enhanced error handling
      if (err.status === 429) {
        startTransition(() => {
          setModerationError('הגעת למגבלת ההודעות המותרות.');
        });
      } else if (err.status === 400) {
        startTransition(() => {
          setModerationError('נתונים לא תקינים. אנא בדוק את הקלט ונסה שוב.');
        });
      } else if (err.status >= 500) {
        startTransition(() => {
          setModerationError('שגיאת שרת. אנא נסה שוב בעוד כמה רגעים.');
        });
      } else {
        startTransition(() => {
          setError('נכשל בשליחת ההודעה. אנא נסה שוב.');
        });
      }
      
      startTransition(() => {
        setUploadProgress(0);
        setUploadStatus(null);
        // Clear upload refs on error
        activeUploadXHR.current = null;
        activeMultipartAbortController.current = null;
        activeMultipartUploadId.current = null;
      });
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

  // Cancel active upload
  const handleCancelUpload = async () => {
    // Cancel single PUT upload
    if (activeUploadXHR.current) {
      activeUploadXHR.current.abort();
      activeUploadXHR.current = null;
    }
    
    // Cancel multipart upload
    if (activeMultipartAbortController.current) {
      activeMultipartAbortController.current.abort();
      
      // Abort multipart upload on server if uploadId exists
      if (activeMultipartUploadId.current) {
        try {
          await abortMultipartUpload(
            activeMultipartUploadId.current.uploadId,
            activeMultipartUploadId.current.objectKey
          );
        } catch (error) {
          console.warn('Failed to abort multipart upload on server:', error);
        }
        activeMultipartUploadId.current = null;
      }
      
      activeMultipartAbortController.current = null;
    }
    
    // Reset upload state
    setIsSending(false);
    setUploadProgress(0);
    setUploadStatus(null);
    setImageError(null);
    setModerationError(null);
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

  // Show FAB for guests who have a name (even if they've reached limit, so they can see the message)
  const showUploadFab = !isEventManager && guestName;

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
        <LiveSocialFeed
          posts={posts.filter((post) => post.type === 'image' && post.imageUrl)}
          guestId={guestId}
          onLike={handleLikeToggle}
          onAddComment={handleAddComment}
          likeBusy={likeBusy}
          commentBusy={commentBusy}
          formatPostTime={formatPostTime}
          event={event}
        />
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
        onCancelUpload={handleCancelUpload}
      />
    </>
  );
};

export default LiveSocialFeedPage;

