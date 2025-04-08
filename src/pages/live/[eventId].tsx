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
import { checkFileForNSFW, checkImageForNSFW, initNsfwModel } from '@/utils/nsfwCheck';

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

  // Initialize NSFW detection model
  useEffect(() => {
    const loadNsfwModel = async () => {
      try {
        await initNsfwModel();
      } catch (err) {
        console.error('Failed to initialize NSFW model:', err);
      }
    };
    
    loadNsfwModel();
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

  // Listen for posts in the posts collection
  useEffect(() => {
    if (!eventId) return;
    
    // Create a query to get posts for this event, ordered by timestamp
    const postsQuery = query(
      collection(db, 'posts'),
      where('eventId', '==', eventId),
      where('status', '==', 'approved'), // Only show approved posts
      orderBy('createdAt', 'asc')
    );
    
    // Subscribe to real-time updates
    const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
      const newPosts: Post[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        newPosts.push({
          id: doc.id,
          content: data.content,
          guestName: data.guestName,
          guestId: data.guestId,
          eventId: data.eventId,
          createdAt: data.createdAt,
          type: data.type,
          imageData: data.imageData,
          status: data.status
        });
      });
      
      setTextPosts(newPosts.filter(post => post.type === 'text'));
      setImagePosts(newPosts.filter(post => post.type === 'image'));
    }, (err) => {
      console.error('Error listening for posts:', err);
      setError('Failed to load messages');
    });
    
    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [eventId]);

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
      
      // Check for NSFW content
      try {
        setIsSending(true); // Show loading state while checking
        const nsfwCheckResult = await checkFileForNSFW(file);
        
        if (nsfwCheckResult.isNSFW) {
          setImageError('This image appears to contain inappropriate content and cannot be uploaded.');
          setIsSending(false);
          return;
        }
        
        if (nsfwCheckResult.error) {
          console.warn('NSFW check warning:', nsfwCheckResult.error);
          // Continue with upload despite error in safety check
        }
      } catch (err) {
        console.error('Error during NSFW image check:', err);
        // Continue with upload despite error in safety check
      } finally {
        setIsSending(false);
      }
      
      // If all checks pass, set the selected image
      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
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
          
          // Final safety check before upload - redundant but ensures safety
          const nsfwCheckResult = await checkImageForNSFW(imageData);
          if (nsfwCheckResult.isNSFW) {
            setImageError('This image appears to contain inappropriate content and cannot be uploaded.');
            setIsSending(false);
            return;
          }
        } catch (err) {
          console.error('Error processing image:', err);
          setImageError('Failed to process the image. Please try again.');
          setIsSending(false);
          return;
        }
      }
      
      // Add new post to the posts collection
      await addDoc(collection(db, 'posts'), {
        content: newMessage.trim(),
        guestName: guestName.trim(),
        guestId: guestId,
        eventId: eventId,
        createdAt: serverTimestamp(),
        type: postType,
        imageData: imageData,
        status: 'approved' // Auto-approve for now
      });
      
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
          <div style={qrCodeContainerStyle}>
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
            style={qrToggleButtonStyle}
            onClick={() => setShowQRCode(!showQRCode)}
            aria-label={showQRCode ? "Hide QR Code" : "Show QR Code"}
          >
            {showQRCode ? '←' : '→'}
          </button>
        </>
      )}

      <div style={combinedStyles.containerStyle}>
        {/* Event Header */}
        {event && <EventHeader event={event} combinedStyles={combinedStyles} />}
        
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