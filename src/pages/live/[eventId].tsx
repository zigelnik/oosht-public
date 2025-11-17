import { useState, useEffect, useRef, useMemo, startTransition } from 'react';
import { useRouter } from 'next/router';
import { db } from '@/lib/firebaseConfig';
import { auth } from '@/lib/firebaseConfig';
import { signOut } from 'firebase/auth';
import Head from 'next/head';
import { useAuth } from '@/hooks/useAuth';
import { 
  doc, 
  getDoc, 
  collection, 
  query, 
  where,
  orderBy, 
  limit,
  onSnapshot, 
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { moderateContent, containsProfanity } from '@/utils/profanityFilter';
import { nsfwWorker } from '@/utils/nsfwWorker';
import { QRCodeSVG } from 'qrcode.react';
import { 
  checkFileForNSFW, 
  checkImageForNSFW, 
  initNsfwModel, 
  waitForModelReady,
  checkNsfwModelFiles,
  getNsfwModelInstallInstructions
} from '@/utils/nsfwCheck';
import { retryWithBackoff } from '@/utils/retry';
import { performMultipartUpload } from '@/utils/multipartUpload';
import { initializeUploadQueue } from '@/utils/uploadQueue';

// Import types and utilities
import { EventData, Post, formatPostTime } from '@/features/live-feed';
import { 
  MAX_IMAGE_SIZE, 
  getThemeStyles, 
  createBaseStyles, 
  createEventStyles, 
  createCombinedStyles 
} from '@/styles/liveFeed';

// Import components
import { ImageCarousel, MessagesList, VideoPlayer, VideoReadyState } from '@/features/live-feed/components/desktop';
import { PostCreationModal, FloatingActionButton, GuestOnboarding } from '@/features/live-feed/components/mobile';
import NameSetupForm from '@/features/live-feed/components/mobile/GuestOnboarding/NameSetupForm';
import styles from './[eventId].module.css';
import { LoadingState } from '@/features/ui';

export const dynamic = 'force-dynamic';

export async function getServerSideProps() {
  // Disable static optimisation so that this dynamic route is always
  // rendered at request time (needed for Vercel deployment)
  return {
    props: {},
  };
}

const LiveFeedPage = () => {
  const router = useRouter();
  const { eventId } = router.query;
  const { user, loading: authLoading, profile } = useAuth();
  const [event, setEvent] = useState<EventData | null>(null);
  const [imagePosts, setImagePosts] = useState<Post[]>([]);
  const [textPosts, setTextPosts] = useState<Post[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [guestName, setGuestName] = useState('');
  const [tempName, setTempName] = useState('');
  const [guestId, setGuestId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showQRCode, setShowQRCode] = useState(true);
  const [pageUrl, setPageUrl] = useState('');
  const [qrSize, setQrSize] = useState(120); // Default QR code size
  const [posts, setPosts] = useState<Post[]>([]);
  const [isPostsLoading, setIsPostsLoading] = useState(true);
  const [nsfwModelReady, setNsfwModelReady] = useState<boolean>(false);
  const [showGuestOnboarding, setShowGuestOnboarding] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [modalType, setModalType] = useState<'gallery' | 'camera'>('gallery');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [remainingPosts, setRemainingPosts] = useState(5); // Default 5 text posts per guest
  const [remainingPhotoPosts, setRemainingPhotoPosts] = useState(5); // Default 5 photo posts per guest
  const [isChatHidden, setIsChatHidden] = useState(false);
  const [profanityWarning, setProfanityWarning] = useState<string | null>(null);
  const [isEventManager, setIsEventManager] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const uploadQueueInitialized = useRef(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [showVideoReady, setShowVideoReady] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  // Check if user is event manager/owner
  useEffect(() => {
    if (event && user && !user.isAnonymous) {
      const isManager = event.userId === user.uid;
      setIsEventManager(isManager);
    } else {
      setIsEventManager(false);
    }
  }, [event, user]);

  // Handle video state changes
  useEffect(() => {
    if (!event || !isEventManager) {
      setShowVideoReady(false);
      setIsVideoPlaying(false);
      setPresentationMode(false);
      return;
    }

    const videoState = event.presentationVideoState || 'idle';
    const videoEnabled = event.presentationVideoEnabled || false;
    const hasVideoUrl = !!event.presentationVideoUrl;

    // Presentation mode is active when video is enabled and not idle
    if (hasVideoUrl && videoEnabled) {
      setPresentationMode(true);
      if (videoState === 'ready') {
        setShowVideoReady(true);
        setIsVideoPlaying(false);
      } else if (videoState === 'playing') {
        setShowVideoReady(false);
        setIsVideoPlaying(true);
      } else if (videoState === 'paused') {
        // Keep video player visible when paused, don't show ready state
        setShowVideoReady(false);
        setIsVideoPlaying(false);
      } else {
        // idle state
        setShowVideoReady(false);
        setIsVideoPlaying(false);
        setPresentationMode(false);
      }
    } else {
      setShowVideoReady(false);
      setIsVideoPlaying(false);
      setPresentationMode(false);
    }
  }, [event, isEventManager]);

  // Video control handlers
  const handleVideoPlay = async () => {
    if (!eventId || !event) return;
    
    try {
      const eventDocRef = doc(db, 'events', eventId as string);
      await updateDoc(eventDocRef, {
        presentationVideoState: 'playing'
      });
    } catch (err) {
      console.error('Error starting video:', err);
    }
  };

  const handleVideoEnd = async () => {
    if (!eventId || !event) return;
    
    try {
      const eventDocRef = doc(db, 'events', eventId as string);
      // If video is still enabled, set back to 'ready' so it can be played again
      // Otherwise set to 'idle'
      const newState = event.presentationVideoEnabled ? 'ready' : 'idle';
      await updateDoc(eventDocRef, {
        presentationVideoState: newState
      });
      setIsVideoPlaying(false);
    } catch (err) {
      console.error('Error ending video:', err);
    }
  };

  const handleVideoPause = async () => {
    if (!eventId || !event) return;
    
    try {
      const eventDocRef = doc(db, 'events', eventId as string);
      await updateDoc(eventDocRef, {
        presentationVideoState: 'paused'
      });
      // Don't set isVideoPlaying to false here - let the useEffect handle it
      // This keeps the VideoPlayer mounted when paused
    } catch (err) {
      console.error('Error pausing video:', err);
    }
  };

  const handleVideoToggle = async (enabled: boolean) => {
    if (!eventId || !event) return;
    
    try {
      const eventDocRef = doc(db, 'events', eventId as string);
      await updateDoc(eventDocRef, {
        presentationVideoEnabled: enabled,
        presentationVideoState: enabled ? 'ready' : 'idle'
      });
    } catch (err) {
      console.error('Error toggling video:', err);
    }
  };

  const handlePresentationModeToggle = async () => {
    if (!eventId || !event || !event.presentationVideoUrl) return;
    
    const newMode = !presentationMode;
    
    try {
      const eventDocRef = doc(db, 'events', eventId as string);
      if (newMode) {
        // Enable presentation mode - set to ready state to show video
        await updateDoc(eventDocRef, {
          presentationVideoEnabled: true,
          presentationVideoState: 'ready'
        });
        setPresentationMode(true);
        setShowVideoReady(true);
        setIsVideoPlaying(false);
      } else {
        // Disable presentation mode - set to idle, show normal feed
        await updateDoc(eventDocRef, {
          presentationVideoEnabled: false,
          presentationVideoState: 'idle'
        });
        setPresentationMode(false);
        setShowVideoReady(false);
        setIsVideoPlaying(false);
      }
    } catch (err) {
      console.error('Error toggling presentation mode:', err);
    }
  };

  // Check authentication status and handle guest flow
  useEffect(() => {
    // Add debugging for Safari issue
    // console.log('Auth Debug - authLoading:', authLoading, 'user:', !!user, 'profile:', !!profile);
    if (user) {
      // console.log('Auth Debug - user details:', {
        // uid: user.uid,
        // email: user.email,
        // isAnonymous: user.isAnonymous,
        // providerData: user.providerData
      // });
    }
    
    if (!authLoading && eventId) {
      // Safari fix: Check for both authenticated user AND valid profile
      // If user exists but no profile, treat as guest (common Safari private browsing issue)
      const isUserAuthenticated = !!user && !user.isAnonymous && !!profile;
      
      // Special handling for Safari users who have auth state but no profile
      if (user && !user.isAnonymous && !profile) {
        // console.log('Safari Fix - User has auth state but no profile, signing out...');
        signOut(auth).catch(error => {
          // console.error('Error signing out:', error);
        });
        return; // Exit early, let the auth state change trigger this effect again
      }
      
      setIsAuthenticated(isUserAuthenticated);
      
      // If user is event manager, skip guest onboarding and don't show guest features
      if (isUserAuthenticated && event && event.userId === user.uid) {
        setIsEventManager(true);
        if (profile?.name) {
          setGuestName(profile.name);
        }
        setShowGuestOnboarding(false);
        return;
      }
      
      // console.log('Auth Debug - Final isAuthenticated:', isUserAuthenticated);
      
      if (!isUserAuthenticated) {
        // For non-authenticated users (guests), check if they have completed guest onboarding for THIS event
        // Use event-specific localStorage keys
        const eventSpecificGuestName = `guestName_${eventId}`;
        const storedGuestName = localStorage.getItem(eventSpecificGuestName);
        if (!storedGuestName) {
          setShowGuestOnboarding(true);
        } else {
          setGuestName(storedGuestName);
          setShowGuestOnboarding(false);
        }
      } else {
        // For authenticated users who are NOT event managers, treat as guests
        if (profile?.name) {
          setGuestName(profile.name);
        }
        setShowGuestOnboarding(false);
      }
    }
  }, [user, authLoading, profile, eventId, event]);

  // Handle guest onboarding completion
  const handleGuestOnboardingComplete = (name: string) => {
    setGuestName(name);
    // Store guest name with event-specific key
    if (eventId) {
      localStorage.setItem(`guestName_${eventId}`, name);
    }
    setShowGuestOnboarding(false);
  };

  // Fullscreen functionality
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        // Enter fullscreen
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        // Exit fullscreen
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

  // Get current page URL for QR code - dynamically based on current domain
  useEffect(() => {
    if (typeof window !== 'undefined' && eventId) {
      // Always use the current domain for the QR code
      const currentOrigin = window.location.origin;
      setPageUrl(`${currentOrigin}/live/${eventId}`);
    }
  }, [eventId]);

  // Handle QR code size adjustments
  const increaseQrSize = () => {
    setQrSize(prevSize => Math.min(prevSize + 20, 250)); // Maximum size of 250px
  };

  const decreaseQrSize = () => {
    setQrSize(prevSize => Math.max(prevSize - 20, 90)); // Minimum size of 90px
  };

  // Generate or retrieve guest ID from localStorage (event-specific)
  useEffect(() => {
    // Skip for event managers
    if (isEventManager) {
      return;
    }

    if (!eventId) return;

    // Use event-specific localStorage keys
    const eventSpecificGuestId = `guestId_${eventId}`;
    const storedGuestId = localStorage.getItem(eventSpecificGuestId);
    if (storedGuestId) {
      setGuestId(storedGuestId);
    } else {
      // Generate new UUID if none exists for this event
      // For authenticated users who are not managers, use their UID as guestId
      if (isAuthenticated && user?.uid) {
        setGuestId(user.uid);
        localStorage.setItem(eventSpecificGuestId, user.uid);
      } else {
        const newGuestId = uuidv4();
        localStorage.setItem(eventSpecificGuestId, newGuestId);
        setGuestId(newGuestId);
      }
    }

    // For guest users only - try to get saved guest name for this event
    if (!isAuthenticated) {
      const eventSpecificGuestName = `guestName_${eventId}`;
      const storedGuestName = localStorage.getItem(eventSpecificGuestName);
      if (storedGuestName) {
        setGuestName(storedGuestName);
      }
    }
  }, [isAuthenticated, eventId, isEventManager, user]);

  // Track remaining posts for guests using aggregated counters - skip for event managers
  useEffect(() => {
    if (isEventManager) {
      // Event managers have unlimited posts
      setRemainingPosts(Infinity);
      setRemainingPhotoPosts(Infinity);
      return;
    }

    // Track posts for both authenticated and non-authenticated guests
    if (guestId && eventId && event) {
      const MAX_POSTS_PER_GUEST = event.maxTextPostsPerGuest ?? 5;
      const MAX_PHOTO_POSTS_PER_GUEST = event.maxPhotoPostsPerGuest ?? 5;
      
      // Single listener on eventGuests document instead of two separate queries
      const guestDocId = `${eventId}_${guestId}`;
      const guestRef = doc(db, 'eventGuests', guestDocId);
      
      const unsubscribe = onSnapshot(guestRef, (guestDoc) => {
        if (guestDoc.exists()) {
          const guestData = guestDoc.data();
          const textPostCount = guestData?.textPostCount ?? 0;
          const photoPostCount = guestData?.photoPostCount ?? 0;
          
          const remainingText = Math.max(0, MAX_POSTS_PER_GUEST - textPostCount);
          const remainingPhotos = Math.max(0, MAX_PHOTO_POSTS_PER_GUEST - photoPostCount);
          
          setRemainingPosts(remainingText);
          setRemainingPhotoPosts(remainingPhotos);
        } else {
          // Guest document doesn't exist yet (will be created on first post)
          setRemainingPosts(MAX_POSTS_PER_GUEST);
          setRemainingPhotoPosts(MAX_PHOTO_POSTS_PER_GUEST);
        }
      }, (err) => {
        // If document doesn't exist, that's okay - guest hasn't posted yet
        // Set to max limits
        setRemainingPosts(MAX_POSTS_PER_GUEST);
        setRemainingPhotoPosts(MAX_PHOTO_POSTS_PER_GUEST);
      });
      
      return () => unsubscribe();
    }
  }, [guestId, eventId, isEventManager, event]);

  // Subscribe to event data (real-time) so moderation toggle updates immediately
  useEffect(() => {
    if (!eventId) return;
    setIsLoading(true);
    try {
      const eventDocRef = doc(db, 'events', eventId as string);
      const unsubscribe = onSnapshot(eventDocRef, (eventDoc) => {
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
          userId: eventData.userId, // Event creator/owner ID
          moderationEnabled: eventData.moderationEnabled || false,
          imageModerationEnabled: eventData.imageModerationEnabled || false,
          vendorModerationEnabled: eventData.vendorModerationEnabled !== undefined ? eventData.vendorModerationEnabled : true,
          maxTextPostsPerGuest: eventData.maxTextPostsPerGuest ?? 5,
          maxPhotoPostsPerGuest: eventData.maxPhotoPostsPerGuest ?? 5,
          imageTransitionSpeed: eventData.imageTransitionSpeed ?? 2000,
          profanityFilterEnabled: eventData.profanityFilterEnabled !== undefined ? eventData.profanityFilterEnabled : true,
          galleryUploadDisabled: eventData.galleryUploadDisabled !== undefined ? eventData.galleryUploadDisabled : true, // Default to true
          presentationVideoUrl: eventData.presentationVideoUrl,
          presentationVideoEnabled: eventData.presentationVideoEnabled || false,
          presentationVideoState: eventData.presentationVideoState || 'idle',
          useLegacyFeed: eventData.useLegacyFeed ?? false,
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
          }
        });
        setIsLoading(false);
      }, (err) => {
        console.error('Error fetching event:', err);
        setError('Failed to load event details');
        setIsLoading(false);
      });
      return () => unsubscribe();
    } catch (err) {
      console.error('Error initializing event listener:', err);
      setError('Failed to load event details');
      setIsLoading(false);
    }
  }, [eventId]);

  // Fetch posts from Firestore with incremental updates and pagination
  useEffect(() => {
    if (!eventId) return;

    try {
      // Create a query for posts sorted by createdAt timestamp in descending order
      // Limit to 50 most recent posts to keep snapshots lightweight
      const postsRef = collection(db, 'posts');
      const postsQuery = query(
        postsRef,
        where('eventId', '==', eventId),
        where('status', '==', 'approved'), // Only show approved posts
        orderBy('createdAt', 'desc'),
        limit(50)
      );

      // Set up real-time listener with incremental updates using docChanges()
      let isInitialLoad = true;
      
      const unsubscribe = onSnapshot(
        postsQuery,
        { includeMetadataChanges: false },
        (snapshot) => {
          // Process changes incrementally instead of rebuilding entire array
          const changes = snapshot.docChanges();
          
          // On initial load, build from all documents; on subsequent updates, process changes incrementally
          if (isInitialLoad) {
            // Initial load: build arrays from all documents
            const fetchedPosts: Post[] = [];
            snapshot.forEach((doc) => {
              const data = doc.data();
              fetchedPosts.push({
                id: doc.id,
                ...data
              } as Post);
            });

            // Separate posts by type
            const textPosts = fetchedPosts.filter(post => post.type === 'text');
            const imagePosts = fetchedPosts.filter(post => post.type === 'image');

            // Sort by createdAt descending
            fetchedPosts.sort((a, b) => {
              const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
              const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
              return bTime - aTime;
            });
            
            textPosts.sort((a, b) => {
              const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
              const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
              return bTime - aTime;
            });
            
            imagePosts.sort((a, b) => {
              const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
              const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
              return bTime - aTime;
            });

            setPosts(fetchedPosts);
            // Use startTransition for non-critical UI updates
            startTransition(() => {
              setTextPosts(textPosts);
              setImagePosts(imagePosts);
            });
            setIsPostsLoading(false);
            isInitialLoad = false;
          } else {
            // Incremental updates: process only changed documents
            setPosts(prevPosts => {
              const postsMap = new Map(prevPosts.map(post => [post.id, post]));
              
              changes.forEach(change => {
                if (change.type === 'added') {
                  const data = change.doc.data();
                  postsMap.set(change.doc.id, {
                    id: change.doc.id,
                    ...data
                  } as Post);
                } else if (change.type === 'removed') {
                  postsMap.delete(change.doc.id);
                } else if (change.type === 'modified') {
                  const data = change.doc.data();
                  postsMap.set(change.doc.id, {
                    id: change.doc.id,
                    ...data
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

            // Update separate arrays for text and image posts
            startTransition(() => {
              setTextPosts(prevTextPosts => {
                const textPostsMap = new Map(prevTextPosts.map(post => [post.id, post]));
                
                changes.forEach(change => {
                  const data = change.doc.data();
                  const post = {
                    id: change.doc.id,
                    ...data
                  } as Post;
                  
                  if (post.type === 'text') {
                    if (change.type === 'added' || change.type === 'modified') {
                      textPostsMap.set(change.doc.id, post);
                    } else if (change.type === 'removed') {
                      textPostsMap.delete(change.doc.id);
                    }
                  } else {
                    // Remove from text posts if it's not a text post
                    textPostsMap.delete(change.doc.id);
                  }
                });
                
                const updatedTextPosts = Array.from(textPostsMap.values());
                updatedTextPosts.sort((a, b) => {
                  const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
                  const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
                  return bTime - aTime;
                });
                
                return updatedTextPosts;
              });
            });

            startTransition(() => {
              setImagePosts(prevImagePosts => {
                const imagePostsMap = new Map(prevImagePosts.map(post => [post.id, post]));
                
                changes.forEach(change => {
                  const data = change.doc.data();
                  const post = {
                    id: change.doc.id,
                    ...data
                  } as Post;
                  
                  if (post.type === 'image') {
                    if (change.type === 'added' || change.type === 'modified') {
                      imagePostsMap.set(change.doc.id, post);
                    } else if (change.type === 'removed') {
                      imagePostsMap.delete(change.doc.id);
                    }
                  } else {
                    // Remove from image posts if it's not an image post
                    imagePostsMap.delete(change.doc.id);
                  }
                });
                
                const updatedImagePosts = Array.from(imagePostsMap.values());
                updatedImagePosts.sort((a, b) => {
                  const aTime = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
                  const bTime = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
                  return bTime - aTime;
                });
                
                return updatedImagePosts;
              });
            });
          }
        },
        (error) => {
          console.error("Error fetching posts:", error);
          setError('Failed to load posts');
          setIsPostsLoading(false);
        }
      );

      // Cleanup subscription on unmount
      return () => unsubscribe();
    } catch (error) {
      console.error("Error in posts effect:", error);
      setError('Failed to load posts');
      setIsPostsLoading(false);
    }
  }, [eventId, db]);

  // Handle file selection
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    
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

  // Clear selected image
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
    if (!isEventManager && !selectedImage && remainingPosts <= 0) {
      setModerationError('You have reached the maximum number of text posts allowed.');
      return;
    }
    
    // Client-side quota check for UX (server will enforce)
    if (!isEventManager && selectedImage && remainingPhotoPosts <= 0) {
      setModerationError('You have reached the maximum number of photo posts allowed.');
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
    setRetryAttempt(0);
    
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
            imageUrl = await retryWithBackoff(
              async () => {
                setRetryAttempt(0); // Reset on new attempt
                return await performMultipartUpload(
                  selectedImage,
                  eventId as string,
                  selectedImage.type,
                  (progress) => {
                    setUploadProgress(progress);
                    if (progress < 10) {
                      setUploadStatus('מתחיל העלאה...');
                    } else if (progress < 90) {
                      setUploadStatus(`מעלה... ${Math.round(progress)}%`);
                    } else {
                      setUploadStatus('מסיים העלאה...');
                    }
                  }
                );
              },
              {
                maxRetries: 3,
                initialDelay: 1000,
                retryable: (error, attempt = 0) => {
                  const isRetryable = error.message?.includes('Network') || 
                                     error.message?.includes('timeout') ||
                                     error.message?.includes('Failed to');
                  if (isRetryable) {
                    setRetryAttempt(attempt);
                    setUploadStatus(`מנסה שוב... (ניסיון ${attempt + 1}/3)`);
                  }
                  return isRetryable;
                },
              }
            );
          } else {
            // Use single PUT for smaller files with retry and progress
            setUploadStatus('מתחיל העלאה...');
            imageUrl = await retryWithBackoff(
              async () => {
                setRetryAttempt(0); // Reset on new attempt
                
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
                      setUploadProgress(100);
                      setUploadStatus('העלאה הושלמה');
                      resolve(publicUrl);
                    } else {
                      reject(new Error(`Upload failed with status ${xhr.status}`));
                    }
                  });
                  
                  xhr.addEventListener('error', () => {
                    reject(new Error('Network error during upload'));
                  });
                  
                  xhr.addEventListener('abort', () => {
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
                    setRetryAttempt(attempt);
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
        } catch (err: any) {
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
        setProfanityWarning(null);
        clearSelectedImage(); // This will also clear imageError
        setUploadProgress(0);
        setUploadStatus(null);
        setRetryAttempt(0);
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
        setRetryAttempt(0);
      });
    } finally {
      setIsSending(false);
    }
  };

  // Handle form submission from the modal
  const handleSubmitFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSendMessage(e);
    if (!error && !moderationError) {
      setIsModalOpen(false);
    }
  };

  // Check for profanity in real-time as user types (only if profanity filter is enabled)
  useEffect(() => {
    if (event?.profanityFilterEnabled === false) {
      setProfanityWarning(null);
      return;
    }
    
    if (newMessage.trim()) {
      const hasProfanity = containsProfanity(newMessage.trim());
      if (hasProfanity) {
        setProfanityWarning('ההודעה שלך מכילה תוכן לא הולם. אנא שנה את הטקסט.');
      } else {
        setProfanityWarning(null);
      }
    } else {
      setProfanityWarning(null);
    }
  }, [newMessage, event?.profanityFilterEnabled]);

  // Function to handle temporary name input without submitting
  const handleTempNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTempName(e.target.value);
  };

  // Function to handle name input key press to prevent Enter submission
  const handleNameKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Prevent form submission on Enter key
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  // Function to set name button click - explicit commit of name
  const commitName = () => {
    const trimmedName = tempName.trim();
    if (trimmedName && eventId) {
      setGuestName(trimmedName);
      // Store guest name with event-specific key
      localStorage.setItem(`guestName_${eventId}`, trimmedName);
    }
  };

  // Open modal with specific type
  const openModal = (type: 'gallery' | 'camera' = 'gallery') => {
    setModalType(type);
    setIsModalOpen(true);
  };

  // Handle gallery upload action
  const handleGalleryUpload = () => {
    openModal('gallery');
  };

  // Handle camera capture action
  const handleCameraCapture = () => {
    openModal('camera');
  };

  // Close modal
  const closeModal = () => {
    setIsModalOpen(false);
    setNewMessage('');
    clearSelectedImage();
  };

  // Get styles from the styles file
  const baseStyles = createBaseStyles(event);
  const themeStyles = getThemeStyles(event?.designSettings?.theme);
  const eventStyles = createEventStyles(event, baseStyles.messageStyle, baseStyles.buttonStyle);
  const combinedStyles = createCombinedStyles(baseStyles, themeStyles);

  // QR code styles
  const qrCodeContainerStyle: React.CSSProperties = {
    position: 'fixed',
    left: '20px',
    top: '50%',
    transform: 'translateY(-50%)',
    backgroundColor: 'white',
    padding: '15px',
    borderRadius: '8px',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
    textAlign: 'center',
    display: showQRCode ? 'block' : 'none',
    zIndex: 100,
    width: `${qrSize + 50}px` // Adjust container width based on QR size
  };

  const qrToggleButtonStyle: React.CSSProperties = {
    position: 'fixed',
    left: showQRCode ? `${qrSize + 85}px` : '20px', // Adjust position based on QR container width
    top: '50%',
    transform: 'translateY(-50%)',
    backgroundColor: event?.designSettings?.primaryColor || '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '50%',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 5px rgba(0, 0, 0, 0.2)',
    cursor: 'pointer',
    zIndex: 101
  };

  const sizeButtonStyle: React.CSSProperties = {
    backgroundColor: '#eaeaea',
    color: '#333',
    border: 'none',
    borderRadius: '50%',
    width: '24px',
    height: '24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    padding: 0,
    margin: '0 5px',
    userSelect: 'none'
  };

  const sizeControlsStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '8px',
    gap: '5px'
  };

  // Add a development-only function to check model status
  useEffect(() => {
    // Skip in production
    if (process.env.NODE_ENV !== 'development') {
      return;
    }
    
    const checkModelStatus = async () => {
      try {
        // Check if model files are available
        const modelStatus = await checkNsfwModelFiles();
        // console.log('NSFW model status:', modelStatus);
        
        if (!modelStatus.available) {
          // console.info('===== NSFW MODEL INSTALLATION INSTRUCTIONS =====');
          // console.info(getNsfwModelInstallInstructions());
          // console.info('===============================================');
        }
      } catch (error) {
        // console.error('Error checking model status:', error);
      }
    };
    
    // Run the check
    checkModelStatus();
  }, []);

  // Show guest onboarding for guests (not managers) who haven't set up their name for this event
  if (!isEventManager && showGuestOnboarding && !authLoading && !isLoading && event) {
    return (
      <>
        <Head>
          <title>{event?.name || 'Event Live Feed'}</title>
          <meta name="description" content={`Live feed for ${event?.name || 'event'}`} />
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
      <div style={createBaseStyles(event).containerStyle}>
        <div style={{ color: 'red', textAlign: 'center', padding: '50px' }}>
          {error}
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{event?.name || 'Event Live Feed'}</title>
        <meta name="description" content={`Live feed for ${event?.name || 'event'}`} />
      </Head>

      {/* QR Code Display - Only show for authenticated users, hide for guests */}
      {pageUrl && isAuthenticated && (
        <>
          <div className={`${styles.qrCodeContainer} ${!showQRCode ? styles.hidden : ''}`}>
            <QRCodeSVG value={pageUrl} size={qrSize} />
            
            {/* Size controls */}
            <div className={styles.sizeControls}>
              {/* adjust size of QR code  -------------------

              <button 
                className={styles.sizeButton}
                onClick={decreaseQrSize}
                disabled={qrSize <= 90}
                aria-label="Decrease QR code size"
              >
                −
              </button>
              <button 
                className={styles.sizeButton}
                onClick={increaseQrSize}
                disabled={qrSize >= 250}
                aria-label="Increase QR code size"
              >
                +
              </button>
              ------------------
              */}

            </div>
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
        //    aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        //    title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullscreen ? '✕' : '⛶'}
          </button>

          {/* Chat Toggle Button - Desktop Only */}
          <button 
            className={`${styles.chatToggleButton} ${isChatHidden ? styles.chatHidden : ''}`}
            onClick={() => setIsChatHidden(!isChatHidden)}
         //   aria-label={isChatHidden ? "Show Chat" : "Hide Chat"}
         //   title={isChatHidden ? "Show Chat" : "Hide Chat"}
          >
            {isChatHidden ? (
              <img src="/assets/icons/right_arrow_pink.svg" alt="Show Chat" style={{ width: '24px', height: '24px', transform: 'scaleX(-1)' }} />
            ) : (
              <img src="/assets/icons/right_arrow_pink.svg" alt="Hide Chat" style={{ width: '24px', height: '24px', marginLeft: '50px' }} />
            )}
          </button>

        </>
      )}

      {/* Video Ready State - Show when presentation mode is enabled and video is in ready state (hasn't started yet) */}
      {presentationMode && showVideoReady && isEventManager && event?.presentationVideoUrl && (
        <VideoReadyState
          videoUrl={event.presentationVideoUrl}
          onPlay={handleVideoPlay}
        />
      )}

      {/* Video Player - Show when video is playing or paused (already started) */}
      {presentationMode && !showVideoReady && isEventManager && event?.presentationVideoUrl && (
        <VideoPlayer
          videoUrl={event.presentationVideoUrl}
          onVideoEnd={handleVideoEnd}
          onPause={handleVideoPause}
          onPlay={handleVideoPlay}
          isPlaying={isVideoPlaying}
        />
      )}

      {/* Normal Feed - Hide when presentation mode is active for event managers */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
        display: 'flex',
        visibility: (presentationMode && isEventManager) ? 'hidden' : 'visible',
        zIndex: (presentationMode && isEventManager) ? 1 : 10
      }}>
        {/* Image Carousel for photos */}
        <ImageCarousel 
          imagePosts={imagePosts} 
          formatPostTime={formatPostTime} 
          eventStyles={eventStyles} 
          themeStyles={themeStyles} 
          isChatHidden={isChatHidden}
          imageTransitionSpeed={event?.imageTransitionSpeed ?? 2000}
        />
        
        {/* Text Messages List */}
        <MessagesList 
          textPosts={textPosts} 
          guestId={guestId} 
          eventStyles={eventStyles} 
          formatPostTime={formatPostTime} 
          isChatHidden={isChatHidden}
        />
        
        {/* Floating Action Button - Show only for guests (not managers) who have a name and haven't reached photo post limit */}
        {!isEventManager && guestName && remainingPhotoPosts > 0 && (
          <div className={styles.fabContainer}>
            <FloatingActionButton 
              onGalleryUpload={handleGalleryUpload}
              onCameraCapture={handleCameraCapture}
              primaryColor="#f4066b"
              galleryUploadDisabled={event?.galleryUploadDisabled === false ? false : true} // Explicitly convert to boolean
            />
          </div>
        )}
        
        {/* Modal for creating posts */}
        <PostCreationModal 
          isOpen={isModalOpen}
          onClose={closeModal}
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
          modalType={modalType}
          remainingPosts={remainingPosts}
          remainingPhotoPosts={remainingPhotoPosts}
          isAuthenticated={isAuthenticated}
          uploadProgress={uploadProgress}
          uploadStatus={uploadStatus}
        />
        
        {/* Name input form (only for guests who haven't completed onboarding) */}
        {!isEventManager && !isAuthenticated && !guestName && !showGuestOnboarding && (
          <NameSetupForm 
            tempName={tempName}
            setTempName={setTempName}
            handleTempNameChange={handleTempNameChange}
            handleNameKeyPress={handleNameKeyPress}
            commitName={commitName}
            combinedStyles={combinedStyles}
          />
        )}

        {/* Mobile Input Bar - Show only on mobile for guests (not managers) with a name */}
        {!isEventManager && guestName && (
          <div className={styles.mobileInputBar}>
             <button 
               className={styles.mobileInputBarButton}
               onClick={handleSendMessage}
               disabled={isSending || (!newMessage.trim() && !selectedImage) || (remainingPosts <= 0 && !selectedImage) || !!profanityWarning || !!imageError}
               aria-label="Send message"
             >
              <img 
                src="/assets/icons/live-feed/sendmessage.svg" 
                alt="Send" 
                style={{ 
                  width: '40px', 
                  height: '40px', 
                  marginBottom: '14px',
                  opacity: isSending ? 0.5 : 1,
                  transition: 'opacity 0.2s ease'
                }} 
              />
            </button>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && newMessage.trim() && remainingPosts > 0 && !profanityWarning) {
                    handleSendMessage(e as any);
                  }
                }}
                placeholder="מה תאחלו?"
                disabled={isSending || remainingPosts <= 0}
                style={{
                  border: profanityWarning ? '2px solid #e74c3c' : undefined,
                  backgroundColor: profanityWarning ? '#fff5f5' : undefined
                }}
              />
              {profanityWarning && (
                <div style={{
                  fontSize: '11px',
                  color: '#e74c3c',
                  textAlign: 'right',
                  marginRight: '8px',
                  marginTop: '2px',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <span>⚠️</span>
                  <span>{profanityWarning}</span>
                </div>
              )}
              {!profanityWarning && (
                <div style={{
                  fontSize: '12px',
                  textAlign: 'right',
                  fontWeight: '500',
                  //padding: '6px 12px',
                  borderRadius: '6px',
                  marginRight: '8px'
                }}>
                  {remainingPosts > 0 ? (
                    <>
                    <div style={{fontSize: '10px', marginTop: '5px'}}>
                      <span style={{ color: 'white' }}>נותרו </span>
                      <span style={{ color: '#f4066b' }}>{remainingPosts}</span>
                      <span style={{ color: 'white' }}> איחולים להוסיף</span>
                      <span style={{ color: '#f4066b' }}>*</span>
                    </div>
                    </>
                  ) : (
                    <span style={{ color: '#e74c3c', fontWeight: '600' }}>הגעת למגבלת ההודעות</span>
                  )}
                </div>
              )}
            </div>

          </div>
        )}
    </div>

    {/* Presentation Mode Toggle Button - Only for event managers on desktop - Always visible */}
    {isEventManager && event?.presentationVideoUrl && isAuthenticated && (
      <button 
        className={styles.presentationModeButton}
        onClick={handlePresentationModeToggle}
        style={{
          backgroundColor: presentationMode ? '#000000' : 'rgba(49, 31, 97, 0.9)',
          color: 'white',
          border: presentationMode ? '1px solid #FF066C' : 'none'
        }}
        title={presentationMode ? 'מצגת פעילה - לחץ להצגת פיד רגיל' : 'לחץ להצגת מצגת'}
        aria-label={presentationMode ? 'Exit presentation mode' : 'Enter presentation mode'}
      >
        <img 
          src="/assets/icons/live-feed/live_video.svg" 
          alt={presentationMode ? 'Exit presentation mode' : 'Enter presentation mode'}
          style={{
            width: '24px',
            height: '24px',
            objectFit: 'contain'
          }}
        />
      </button>
    )}
    </>
  );
};

export default LiveFeedPage; 