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
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid'; // We'll need to install this
import { moderateContent } from '@/utils/profanityFilter';

interface EventData {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  liveFeedUrl?: string;
  designSettings?: {
    theme: string;
    primaryColor: string;
    secondaryColor: string;
    font: string;
    logoUrl: string;
  };
}

interface Post {
  id: string;
  content: string;
  guestName: string;
  guestId: string;
  eventId: string;
  createdAt: any;
  type: string; // 'text' or 'image'
  imageData?: string; // Base64 encoded image
  status: string;
}

// Maximum size for image uploads (in bytes) - 700KB to stay safely under Firestore's 1MB limit
const MAX_IMAGE_SIZE = 700 * 1024;

const LiveFeedPage = () => {
  const router = useRouter();
  const { eventId } = router.query;
  const [event, setEvent] = useState<EventData | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isSlideShowPaused, setIsSlideShowPaused] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'text' | 'image'>('text');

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
      
      setPosts(newPosts);
      
      // Separate posts by type
      const textOnly = newPosts.filter(post => post.type === 'text');
      const imageOnly = newPosts.filter(post => post.type === 'image');
      
      setTextPosts(textOnly);
      setImagePosts(imageOnly);
      setCurrentImageIndex(0); // Reset carousel on new images
    }, (err) => {
      console.error('Error listening for posts:', err);
      setError('Failed to load messages');
    });
    
    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [eventId]);

  // Scroll to bottom when new posts arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [textPosts]);

  // Set up slideshow for images
  useEffect(() => {
    // Don't set up slideshow if no images or if paused
    if (imagePosts.length === 0 || isSlideShowPaused) return;
    
    // Create interval to advance images every 2 seconds
    const slideshowInterval = setInterval(() => {
      setCurrentImageIndex(prevIndex => (prevIndex + 1) % imagePosts.length);
    }, 2000);
    
    // Cleanup interval on unmount or when dependencies change
    return () => clearInterval(slideshowInterval);
  }, [imagePosts.length, isSlideShowPaused]);

  // Handle file selection
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  // Convert image file to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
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
        } catch (err) {
          console.error('Error converting image to Base64:', err);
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

  // Navigate to next image in carousel (keeping this for potential future use)
  const nextImage = () => {
    if (imagePosts.length > 0) {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % imagePosts.length);
    }
  };

  // Navigate to previous image in carousel (keeping this for potential future use)
  const prevImage = () => {
    if (imagePosts.length > 0) {
      setCurrentImageIndex((prevIndex) => 
        prevIndex === 0 ? imagePosts.length - 1 : prevIndex - 1
      );
    }
  };

  // Toggle slideshow play/pause
  const toggleSlideshow = () => {
    setIsSlideShowPaused(!isSlideShowPaused);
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

  // Switch tabs in modal
  const switchTab = (tab: 'text' | 'image') => {
    setActiveTab(tab);
  };

  // Handle form submission from the modal
  const handleSubmitFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSendMessage(e);
    if (!error && !moderationError) {
      closeModal();
    }
  };

  // Styles
  const containerStyle: React.CSSProperties = {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'Arial, sans-serif'
  };
  
  const headerStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  };
  
  const eventInfoStyle: React.CSSProperties = {
    padding: '15px',
    backgroundColor: '#f0f8ff',
    borderRadius: '8px',
    marginBottom: '20px'
  };
  
  const messagesContainerStyle: React.CSSProperties = {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    height: '400px',
    padding: '15px',
    overflowY: 'auto',
    marginBottom: '20px',
    backgroundColor: '#fff'
  };
  
  const messageStyle: React.CSSProperties = {
    padding: '10px 15px',
    borderRadius: '8px',
    margin: '10px 0',
    maxWidth: '80%',
    wordBreak: 'break-word'
  };
  
  const formStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  };
  
  const inputStyle: React.CSSProperties = {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '16px'
  };
  
  const buttonStyle: React.CSSProperties = {
    padding: '10px 20px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px'
  };
  
  const errorStyle: React.CSSProperties = {
    color: '#f44336',
    fontSize: '14px',
    marginTop: '5px'
  };

  const imagePreviewStyle: React.CSSProperties = {
    marginTop: '10px',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    backgroundColor: '#f9f9f9'
  };

  const carouselContainerStyle: React.CSSProperties = {
    marginBottom: '20px',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '15px',
    backgroundColor: '#fff',
    display: imagePosts.length > 0 ? 'block' : 'none'
  };

  const carouselImageContainerStyle: React.CSSProperties = {
    position: 'relative',
    height: '300px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
    borderRadius: '4px',
    marginBottom: '10px'
  };

  const carouselImageStyle: React.CSSProperties = {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'contain'
  };

  const carouselButtonsStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '0 10px'
  };

  const playPauseButtonStyle: React.CSSProperties = {
    padding: '5px 15px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px',
    display: imagePosts.length > 1 ? 'block' : 'none',
    margin: '0 10px'
  };

  const carouselInfoStyle: React.CSSProperties = {
    textAlign: 'center',
    fontSize: '14px',
    color: '#666'
  };

  const carouselCaptionStyle: React.CSSProperties = {
    padding: '10px',
    borderTop: '1px solid #eee',
    marginTop: '10px'
  };

  const fabButtonStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: '#4CAF50',
    color: 'white',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: '30px',
    boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
    cursor: 'pointer',
    border: 'none',
    zIndex: 1000
  };

  const modalOverlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: isModalOpen ? 'flex' : 'none',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1001
  };

  const modalStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '20px',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '90vh',
    overflow: 'auto',
    position: 'relative'
  };

  const modalHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  };

  const closeButtonStyle: React.CSSProperties = {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#666'
  };

  const tabsStyle: React.CSSProperties = {
    display: 'flex',
    borderBottom: '1px solid #ddd',
    marginBottom: '20px'
  };

  const tabStyle: React.CSSProperties = {
    padding: '10px 20px',
    cursor: 'pointer',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    fontSize: '16px'
  };

  const activeTabStyle: React.CSSProperties = {
    ...tabStyle,
    borderBottomColor: '#4CAF50',
    fontWeight: 'bold'
  };

  // Get dynamic styles based on event design settings
  const getEventStyles = () => {
    if (!event || !event.designSettings) return {};
    
    const { primaryColor, secondaryColor, font } = event.designSettings;
    
    return {
      containerStyle: {
        ...containerStyle,
        fontFamily: font || 'Arial, sans-serif'
      },
      headerStyle: {
        ...headerStyle,
        backgroundColor: primaryColor || '#4CAF50',
        color: '#fff'
      },
      eventInfoStyle: {
        ...eventInfoStyle,
        borderLeft: `4px solid ${secondaryColor || '#2196F3'}`
      },
      buttonStyle: {
        ...buttonStyle,
        backgroundColor: primaryColor || '#4CAF50'
      },
      secondaryButtonStyle: {
        ...buttonStyle,
        backgroundColor: secondaryColor || '#2196F3'
      },
      userMessageStyle: {
        ...messageStyle,
        backgroundColor: `${primaryColor}22`, // Add transparency
        border: `1px solid ${primaryColor}44`,
        alignSelf: 'flex-end'
      },
      otherMessageStyle: {
        ...messageStyle,
        backgroundColor: '#f5f5f5',
        border: '1px solid #e0e0e0',
        alignSelf: 'flex-start'
      },
      playPauseButtonStyle: {
        ...playPauseButtonStyle,
        backgroundColor: primaryColor || '#4CAF50'
      }
    };
  };

  // Apply theme styles
  const applyThemeStyles = () => {
    if (!event || !event.designSettings) return {};
    
    const { theme } = event.designSettings;
    
    switch (theme) {
      case 'Modern':
        return {
          containerStyle: {
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
          },
          headerStyle: {
            borderRadius: '8px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          },
          formStyle: {
            borderRadius: '8px'
          },
          carouselContainerStyle: {
            borderRadius: '12px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
          }
        };
      case 'Classic':
        return {
          containerStyle: {
            border: '1px solid #d0d0d0',
            borderRadius: '4px'
          },
          messagesContainerStyle: {
            backgroundColor: '#fafafa'
          },
          carouselContainerStyle: {
            backgroundColor: '#fafafa',
            border: '1px solid #d0d0d0'
          }
        };
      case 'Elegant':
        return {
          containerStyle: {
            padding: '30px'
          },
          headerStyle: {
            fontFamily: 'Georgia, serif'
          },
          eventInfoStyle: {
            fontStyle: 'italic'
          }
        };
      case 'Playful':
        return {
          containerStyle: {
            borderRadius: '20px'
          },
          headerStyle: {
            borderRadius: '16px'
          },
          inputStyle: {
            borderRadius: '20px',
            border: '2px solid #ddd'
          },
          carouselContainerStyle: {
            borderRadius: '20px'
          },
          carouselImageContainerStyle: {
            borderRadius: '16px'
          }
        };
      case 'Minimal':
        return {
          containerStyle: {
            boxShadow: 'none',
            border: '1px solid #eee'
          },
          headerStyle: {
            boxShadow: 'none',
            borderBottom: '1px solid #eee',
            backgroundColor: 'transparent',
            color: '#333'
          },
          carouselContainerStyle: {
            boxShadow: 'none',
            border: '1px solid #eee'
          }
        };
      default:
        return {};
    }
  };

  // Get combined styles
  const eventStyles = getEventStyles();
  const themeStyles = applyThemeStyles();

  // Combined styles
  const combinedStyles = {
    containerStyle: { ...containerStyle, ...eventStyles.containerStyle, ...themeStyles.containerStyle },
    headerStyle: { ...headerStyle, ...eventStyles.headerStyle, ...themeStyles.headerStyle },
    eventInfoStyle: { ...eventInfoStyle, ...eventStyles.eventInfoStyle, ...themeStyles.eventInfoStyle },
    messagesContainerStyle: { ...messagesContainerStyle, ...themeStyles.messagesContainerStyle },
    formStyle: { ...formStyle, ...themeStyles.formStyle },
    inputStyle: { ...inputStyle, ...themeStyles.inputStyle },
    buttonStyle: { ...buttonStyle, ...eventStyles.buttonStyle },
    carouselContainerStyle: { ...carouselContainerStyle, ...themeStyles.carouselContainerStyle },
    carouselImageContainerStyle: { ...carouselImageContainerStyle, ...themeStyles.carouselImageContainerStyle },
    playPauseButtonStyle: { ...playPauseButtonStyle, ...eventStyles.playPauseButtonStyle },
    fabButtonStyle: { 
      ...fabButtonStyle, 
      backgroundColor: event?.designSettings?.primaryColor || '#4CAF50' 
    },
    modalHeaderStyle: { ...modalHeaderStyle },
    activeTabStyle: { 
      ...activeTabStyle, 
      borderBottomColor: event?.designSettings?.primaryColor || '#4CAF50'
    }
  };

  if (isLoading) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: 'center', padding: '50px' }}>
          Loading event details...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={containerStyle}>
        <div style={{ color: 'red', textAlign: 'center', padding: '50px' }}>
          {error}
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: 'center', padding: '50px' }}>
          Event not found
        </div>
      </div>
    );
  }

  const formatPostTime = (timestamp: any) => {
    if (!timestamp) return '';
    
    try {
      // For Firestore timestamps
      if (timestamp.toDate) {
        return new Date(timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      
      // For regular timestamps
      return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // Render the carousel
  const renderImageCarousel = () => {
    if (imagePosts.length === 0) {
      return null;
    }

    const currentImage = imagePosts[currentImageIndex];

    return (
      <div style={combinedStyles.carouselContainerStyle}>
        <h3 style={{ margin: '0 0 10px 0' }}>Event Photos</h3>
        <div style={combinedStyles.carouselImageContainerStyle}>
          <img
            src={currentImage?.imageData}
            alt={`Photo by ${currentImage?.guestName}`}
            style={carouselImageStyle}
          />
        </div>

        <div style={carouselButtonsStyle}>
          <div style={carouselInfoStyle}>
            {currentImageIndex + 1} of {imagePosts.length}
          </div>
          {imagePosts.length > 1 && (
            <button 
              onClick={toggleSlideshow} 
              style={combinedStyles.playPauseButtonStyle}
            >
              {isSlideShowPaused ? 'Play' : 'Pause'}
            </button>
          )}
        </div>

        <div style={carouselCaptionStyle}>
          <div style={{ fontWeight: 'bold' }}>
            {currentImage?.guestName}
            <span style={{ fontWeight: 'normal', fontSize: '12px', color: '#666', marginLeft: '10px' }}>
              {formatPostTime(currentImage?.createdAt)}
            </span>
          </div>
          {currentImage?.content && (
            <div style={{ marginTop: '5px' }}>{currentImage.content}</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <Head>
        <title>{event?.name || 'Event Live Feed'}</title>
        <meta name="description" content={`Live feed for ${event?.name || 'event'}`} />
      </Head>

      <div style={combinedStyles.containerStyle}>
        <div style={combinedStyles.headerStyle}>
          <h1 style={{ margin: 0, padding: '15px' }}>
            {event?.designSettings?.logoUrl && (
              <img 
                src={event.designSettings.logoUrl} 
                alt={`${event.name} logo`} 
                style={{ 
                  maxHeight: '60px', 
                  maxWidth: '200px', 
                  marginRight: '15px',
                  verticalAlign: 'middle'
                }} 
              />
            )}
            {event?.name || 'Event Feed'}
          </h1>
        </div>
        
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '50px' }}>Loading event details...</div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '50px', color: 'red' }}>{error}</div>
        ) : event ? (
          <>
            <div style={combinedStyles.eventInfoStyle}>
              <div style={{ marginBottom: '5px' }}>
                <strong>Date:</strong> {new Date(event.date).toLocaleDateString()}
              </div>
              <div style={{ marginBottom: '5px' }}>
                <strong>Location:</strong> {event.location}
              </div>
              <div>
                <strong>Type:</strong> {event.type}
              </div>
            </div>
            
            {/* Image Carousel */}
            {renderImageCarousel()}
            
            {/* Text Messages */}
            <div style={combinedStyles.messagesContainerStyle}>
              {textPosts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px', color: '#666' }}>
                  No messages yet. Be the first to post!
                </div>
              ) : (
                textPosts.map(post => (
                  <div 
                    key={post.id}
                    style={{
                      ...(post.guestId === guestId ? eventStyles.userMessageStyle : eventStyles.otherMessageStyle),
                      marginLeft: post.guestId === guestId ? 'auto' : '0',
                      marginRight: post.guestId === guestId ? '0' : 'auto'
                    }}
                  >
                    <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
                      {post.guestName} {post.guestId === guestId && '(You)'}
                    </div>
                    <div>{post.content}</div>
                    <div style={{ fontSize: '12px', color: '#888', marginTop: '5px', textAlign: 'right' }}>
                      {formatPostTime(post.createdAt)}
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
            
            {/* Floating Action Button - Only show if user has set their name */}
            {guestName && (
              <button 
                style={combinedStyles.fabButtonStyle as React.CSSProperties}
                onClick={openModal}
                aria-label="Create post"
              >
                +
              </button>
            )}
            
            {/* Modal for creating posts */}
            <div style={modalOverlayStyle} onClick={closeModal}>
              <div style={modalStyle} onClick={e => e.stopPropagation()}>
                <div style={combinedStyles.modalHeaderStyle}>
                  <h3 style={{ margin: 0 }}>Create Post</h3>
                  <button style={closeButtonStyle} onClick={closeModal}>×</button>
                </div>
                
                {/* Tabs */}
                <div style={tabsStyle}>
                  <button 
                    style={activeTab === 'text' ? combinedStyles.activeTabStyle as React.CSSProperties : tabStyle}
                    onClick={() => switchTab('text')}
                  >
                    Text Message
                  </button>
                  <button 
                    style={activeTab === 'image' ? combinedStyles.activeTabStyle as React.CSSProperties : tabStyle}
                    onClick={() => switchTab('image')}
                  >
                    Upload Image
                  </button>
                </div>
                
                {/* Tab content */}
                <form onSubmit={handleSubmitFromModal} style={{ display: 'flex', flexDirection: 'column' }}>
                  {/* Text tab */}
                  {activeTab === 'text' && (
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      style={{ 
                        ...combinedStyles.inputStyle,
                        minHeight: '120px',
                        resize: 'vertical',
                        marginBottom: '15px'
                      }}
                      placeholder="Write your message here..."
                      required
                    />
                  )}
                  
                  {/* Image tab */}
                  {activeTab === 'image' && (
                    <div style={{ marginBottom: '15px' }}>
                      <div style={{ marginBottom: '10px' }}>
                        <input
                          id="modal-image-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          ref={fileInputRef}
                          style={{ width: '100%' }}
                        />
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                          Maximum image size: {MAX_IMAGE_SIZE / 1024}KB
                        </div>
                      </div>
                      
                      {imagePreview && (
                        <div style={imagePreviewStyle}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <p style={{ margin: 0, fontWeight: 'bold' }}>Image Preview:</p>
                            <button
                              type="button"
                              onClick={clearSelectedImage}
                              style={{
                                padding: '5px 10px',
                                backgroundColor: '#f44336',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                              }}
                            >
                              Clear
                            </button>
                          </div>
                          <img 
                            src={imagePreview} 
                            alt="Selected preview" 
                            style={{ 
                              maxWidth: '100%', 
                              maxHeight: '200px',
                              borderRadius: '4px'
                            }} 
                          />
                        </div>
                      )}
                      
                      <textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        style={{ 
                          ...combinedStyles.inputStyle,
                          minHeight: '60px',
                          resize: 'vertical',
                          marginTop: '15px'
                        }}
                        placeholder="Add a caption (optional)"
                      />
                    </div>
                  )}
                  
                  {imageError && (
                    <div style={{ color: 'red', fontSize: '14px', marginBottom: '10px' }}>
                      {imageError}
                    </div>
                  )}
                  
                  {moderationError && (
                    <div style={{ color: 'red', marginBottom: '10px' }}>
                      {moderationError}
                    </div>
                  )}
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>Posting as: <strong>{guestName}</strong></div>
                    <button 
                      type="submit" 
                      disabled={isSending || (activeTab === 'text' && !newMessage.trim()) || (activeTab === 'image' && !selectedImage)}
                      style={{
                        ...combinedStyles.buttonStyle,
                        opacity: isSending || (activeTab === 'text' && !newMessage.trim()) || (activeTab === 'image' && !selectedImage) ? 0.7 : 1
                      }}
                    >
                      {isSending ? 'Sending...' : 'Post'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
            
            {/* Name input form (when the user hasn't set their name) */}
            {!guestName && (
              <div style={{...combinedStyles.formStyle, marginBottom: '20px'}}>
                <div style={{ marginBottom: '10px' }}>
                  <label htmlFor="guestName" style={{ display: 'block', marginBottom: '5px' }}>Your Name:</label>
                  <input
                    type="text"
                    id="guestName"
                    value={tempName}
                    onChange={handleTempNameChange}
                    onKeyPress={handleNameKeyPress}
                    style={combinedStyles.inputStyle}
                    placeholder="Enter your name"
                    autoComplete="off"
                  />
                </div>
                <button 
                  type="button" 
                  onClick={commitName}
                  disabled={!tempName.trim()}
                  style={{
                    ...combinedStyles.buttonStyle,
                    marginTop: '10px',
                    opacity: !tempName.trim() ? 0.7 : 1
                  }}
                >
                  Set Name
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </>
  );
};

export default LiveFeedPage; 