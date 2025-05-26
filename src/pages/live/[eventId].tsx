import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { db } from '@/lib/firebaseConfig';
import Head from 'next/head';
import { 
  doc, 
  getDoc, 
  collection, 
  addDoc, 
  query, 
  where,
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { moderateContent } from '@/utils/profanityFilter';
import { QRCodeSVG } from 'qrcode.react';
import { 
  checkFileForNSFW, 
  checkImageForNSFW, 
  initNsfwModel, 
  waitForModelReady,
  checkNsfwModelFiles,
  getNsfwModelInstallInstructions
} from '@/utils/nsfwCheck';

// Import types and utilities
import { EventData, Post } from '@/components/liveFeed/types';
import { fileToBase64, formatPostTime } from '@/components/liveFeed/utils';
import { 
  MAX_IMAGE_SIZE, 
  getThemeStyles, 
  createBaseStyles, 
  createEventStyles, 
  createCombinedStyles 
} from '@/styles/liveFeed';

// Import components
import EventHeader from '@/components/liveFeed/EventHeader';
import ImageCarousel from '@/components/liveFeed/ImageCarousel';
import MessagesList from '@/components/liveFeed/MessagesList';
import PostCreationModal from '@/components/liveFeed/PostCreationModal';
import NameSetupForm from '@/components/liveFeed/NameSetupForm';
import FloatingActionButton from '@/components/liveFeed/FloatingActionButton';

const LiveFeedPage = () => {
  const router = useRouter();
  const { eventId } = router.query;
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
  const [qrSize, setQrSize] = useState(150); // Default QR code size
  const [posts, setPosts] = useState<Post[]>([]);
  const [isPostsLoading, setIsPostsLoading] = useState(true);
  const [nsfwModelReady, setNsfwModelReady] = useState<boolean>(false);

  // Initialize NSFW detection model
  useEffect(() => {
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
        
        console.log('Starting NSFW model initialization...');
        
        // Attempt to load the model with the enhanced error suppression
        const modelInitialized = await initNsfwModel();
        
        // Restore original error handler
        console.error = originalConsoleError;
        
        if (modelInitialized) {
          console.log('NSFW model initialized successfully');
          setNsfwModelReady(true);
        } else {
          console.warn('NSFW model failed to initialize, content filtering will be disabled');
        }
      } catch (err) {
        console.error('Failed to initialize NSFW model:', err);
      }
    };
    
    loadNsfwModel();

    // Cleanup function that runs when component unmounts
    return () => {
      // If there's any cleanup needed for the NSFW model
      setNsfwModelReady(false);
    };
  }, []);

  // Get current page URL for QR code
  useEffect(() => {
    if (typeof window !== 'undefined' && eventId) {
      // Use the environment variable for the base URL if available, or fallback to window.location.origin
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
      setPageUrl(`${baseUrl}/live/${eventId}`);
    }
  }, [eventId]);

  // Handle QR code size adjustments
  const increaseQrSize = () => {
    setQrSize(prevSize => Math.min(prevSize + 20, 250)); // Maximum size of 250px
  };

  const decreaseQrSize = () => {
    setQrSize(prevSize => Math.max(prevSize - 20, 90)); // Minimum size of 90px
  };

  // Generate or retrieve guest ID from localStorage
  useEffect(() => {
    // Try to get existing guestId from localStorage
    const storedGuestId = localStorage.getItem('guestId');
    if (storedGuestId) {
      setGuestId(storedGuestId);
    } else {
      // Generate new UUID if none exists
      const newGuestId = uuidv4();
      localStorage.setItem('guestId', newGuestId);
      setGuestId(newGuestId);
    }

    // Try to get saved guest name if available
    const storedGuestName = localStorage.getItem('guestName');
    if (storedGuestName) {
      setGuestName(storedGuestName);
    }
  }, []);

  // Fetch event data
  useEffect(() => {
    if (!eventId) return;
    
    const fetchEventData = async () => {
      try {
        const eventDocRef = doc(db, 'events', eventId as string);
        const eventDoc = await getDoc(eventDocRef);
        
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
          moderationEnabled: eventData.moderationEnabled || false,
          designSettings: eventData.designSettings || {
            theme: 'Default',
            primaryColor: '#4CAF50',
            secondaryColor: '#2196F3',
            font: 'Arial, sans-serif',
            logoUrl: '',
          }
        });
        
        setIsLoading(false);
      } catch (err) {
        console.error('Error fetching event:', err);
        setError('Failed to load event details');
        setIsLoading(false);
      }
    };
    
    fetchEventData();
  }, [eventId]);

  // Fetch posts from Firestore
  useEffect(() => {
    if (!eventId) return;

    try {
      // Create a query for posts sorted by createdAt timestamp in descending order
      const postsRef = collection(db, 'posts');
      const postsQuery = query(
        postsRef,
        where('eventId', '==', eventId),
        where('status', '==', 'approved'), // Only show approved posts
        orderBy('createdAt', 'desc')
      );

      // Set up real-time listener
      const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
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

        // Update state
        setPosts(fetchedPosts);
        setTextPosts(textPosts);
        setImagePosts(imagePosts);
        setIsPostsLoading(false);
      }, (error) => {
        console.error("Error fetching posts:", error);
        setError('Failed to load posts');
        setIsPostsLoading(false);
      });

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
      
      // Check file type
      if (!file.type.startsWith('image/')) {
        setImageError('Please select an image file (jpg, png, gif, etc.)');
        return;
      }
      
      // Check file size
      if (file.size > MAX_IMAGE_SIZE) {
        setImageError(`Image is too large. Maximum size is ${MAX_IMAGE_SIZE / 1024}KB.`);
        return;
      }
      
      // Set loading state first, so the UI is responsive
      setIsSending(true);
      
      // Set the image for preview regardless of NSFW status
      // This provides better UX while checks are happening
      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      
      // Ensure NSFW model is ready before checking
      try {
        if (nsfwModelReady) {
          console.log('Performing NSFW check on selected image...');
          const nsfwCheckResult = await checkFileForNSFW(file);
          
          if (nsfwCheckResult.isNSFW) {
            setImageError('This image appears to contain inappropriate content and cannot be uploaded.');
            setSelectedImage(null);
            setImagePreview(null);
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
          } else if (nsfwCheckResult.error) {
            console.warn('NSFW check completed with warning:', nsfwCheckResult.error);
          } else {
            console.log('NSFW check passed - image is appropriate');
          }
        } else {
          console.warn('NSFW model not ready, skipping content check');
        }
      } catch (err) {
        console.error('Error during NSFW image check:', err);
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
    setModerationError(null);
    setImageError(null);
    
    // Validate that we have content (text or image)
    if (!eventId || (!newMessage.trim() && !selectedImage) || !guestName.trim() || !guestId) {
      return;
    }
    
    // Check for profanity in the message and guest name
    if (newMessage.trim()) {
      const messageModeration = moderateContent(newMessage.trim());
      if (!messageModeration.isClean) {
        setModerationError('Your message contains inappropriate content. Please revise and try again.');
        return;
      }
    }
    
    const nameModeration = moderateContent(guestName.trim());
    if (!nameModeration.isClean) {
      setModerationError('Your name contains inappropriate content. Please change your name and try again.');
      return;
    }
    
    setIsSending(true);
    
    try {
      let postType = 'text';
      let imageData = null;
      
      // If we have an image, convert it to Base64
      if (selectedImage) {
        try {
          imageData = await fileToBase64(selectedImage);
          postType = 'image';
          
          // Only perform the second check if the NSFW model is ready
          if (nsfwModelReady) {
            console.log('Performing final NSFW check before submission...');
            // This is intentionally redundant - a final safety check
            const nsfwCheckResult = await checkImageForNSFW(imageData);
            if (nsfwCheckResult.isNSFW) {
              setImageError('This image appears to contain inappropriate content and cannot be uploaded.');
              setIsSending(false);
              return;
            }
          } else {
            console.warn('Skipping final NSFW check - model not ready');
          }
        } catch (err) {
          console.error('Error processing image:', err);
          setImageError('Failed to process the image. Please try again.');
          setIsSending(false);
          return;
        }
      }
      
      // Check if moderation is enabled for this event
      const isModerated = event?.moderationEnabled === true;
      
      // Set the appropriate status based on moderation setting
      const postStatus = isModerated ? 'pending' : 'approved';
      
      // Add new post to the posts collection
      await addDoc(collection(db, 'posts'), {
        content: newMessage.trim(),
        guestName: guestName.trim(),
        guestId: guestId,
        eventId: eventId,
        createdAt: serverTimestamp(),
        type: postType,
        imageData: imageData,
        status: postStatus
      });
      
      // Show notification if post is pending approval
      if (isModerated) {
        setModerationError("Your post has been submitted and is awaiting approval from the event manager.");
        // Wait 3 seconds before clearing the moderation message to ensure it's seen
        setTimeout(() => setModerationError(null), 3000);
      }
      
      // Clear input fields
      setNewMessage('');
      clearSelectedImage();
      
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message');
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
    if (trimmedName) {
      setGuestName(trimmedName);
      localStorage.setItem('guestName', trimmedName);
    }
  };

  // Open modal
  const openModal = () => {
    setIsModalOpen(true);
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
        console.log('NSFW model status:', modelStatus);
        
        if (!modelStatus.available) {
          console.info('===== NSFW MODEL INSTALLATION INSTRUCTIONS =====');
          console.info(getNsfwModelInstallInstructions());
          console.info('===============================================');
        }
      } catch (error) {
        console.error('Error checking model status:', error);
      }
    };
    
    // Run the check
    checkModelStatus();
  }, []);

  if (isLoading) {
    return (
      <div style={baseStyles.containerStyle}>
        <div style={{ textAlign: 'center', padding: '50px' }}>
          Loading event details...
        </div>
      </div>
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

  return (
    <>
      <Head>
        <title>{event?.name || 'Event Live Feed'}</title>
        <meta name="description" content={`Live feed for ${event?.name || 'event'}`} />
      </Head>

      {/* QR Code Display */}
      {pageUrl && (
        <>
          <div style={{
            ...qrCodeContainerStyle,
            zIndex: 20,
            left: '20px'
          }}>
            <div style={{ marginBottom: '8px', fontWeight: 'bold' }}>Share This Event</div>
            <QRCodeSVG value={pageUrl} size={qrSize} />
            <div style={{ fontSize: '12px', marginTop: '8px' }}>Scan to join</div>
            
            {/* Size controls */}
            <div style={sizeControlsStyle}>
              <button 
                style={sizeButtonStyle} 
                onClick={decreaseQrSize}
                disabled={qrSize <= 90}
                aria-label="Decrease QR code size"
              >
                −
              </button>
              <span style={{ fontSize: '12px' }}>Size</span>
              <button 
                style={sizeButtonStyle} 
                onClick={increaseQrSize}
                disabled={qrSize >= 250}
                aria-label="Increase QR code size"
              >
                +
              </button>
            </div>
          </div>
          <button 
            style={{
              ...qrToggleButtonStyle,
              zIndex: 20,
              left: showQRCode ? `${qrSize + 85}px` : '20px'
            }}
            onClick={() => setShowQRCode(!showQRCode)}
            aria-label={showQRCode ? "Hide QR Code" : "Show QR Code"}
          >
            {showQRCode ? '←' : '→'}
          </button>
        </>
      )}

      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
        display: 'flex'
      }}>
        {/* Image Carousel for photos */}
        <ImageCarousel 
          imagePosts={imagePosts} 
          formatPostTime={formatPostTime} 
          eventStyles={eventStyles} 
          themeStyles={themeStyles} 
        />
        
        {/* Text Messages List */}
        <MessagesList 
          textPosts={textPosts} 
          guestId={guestId} 
          eventStyles={eventStyles} 
          formatPostTime={formatPostTime} 
        />
        
        {/* Floating Action Button - Only show if user has set their name */}
        {guestName && (
          <FloatingActionButton 
            onClick={openModal} 
            primaryColor={event?.designSettings?.primaryColor} 
          />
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
        />
        
        {/* Name input form (when the user hasn't set their name) */}
        {!guestName && (
          <NameSetupForm 
            tempName={tempName}
            setTempName={setTempName}
            handleTempNameChange={handleTempNameChange}
            handleNameKeyPress={handleNameKeyPress}
            commitName={commitName}
            combinedStyles={combinedStyles}
          />
        )}
      </div>
    </>
  );
};

export default LiveFeedPage; 