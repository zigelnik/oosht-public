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
  type: string;
  status: string;
}

const LiveFeedPage = () => {
  const router = useRouter();
  const { eventId } = router.query;
  const [event, setEvent] = useState<EventData | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [guestName, setGuestName] = useState('');
  const [tempName, setTempName] = useState('');
  const [guestId, setGuestId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
          status: data.status
        });
      });
      
      setPosts(newPosts);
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
  }, [posts]);

  // Handle sending a new post
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setModerationError(null);
    
    if (!eventId || !newMessage.trim() || !guestName.trim() || !guestId) {
      return;
    }
    
    // Check for profanity in the message and guest name
    const messageModeration = moderateContent(newMessage.trim());
    const nameModeration = moderateContent(guestName.trim());
    
    // If profanity is detected, show an error and don't submit
    if (!messageModeration.isClean || !nameModeration.isClean) {
      setModerationError('Your message or name contains inappropriate content. Please revise and try again.');
      return;
    }
    
    setIsSending(true);
    
    try {
      // Add new post to the posts collection
      await addDoc(collection(db, 'posts'), {
        content: newMessage.trim(),
        guestName: guestName.trim(),
        guestId: guestId,
        eventId: eventId,
        createdAt: serverTimestamp(),
        type: 'text',
        status: 'approved' // Auto-approve for now
      });
      
      // Clear input field
      setNewMessage('');
      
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
    buttonStyle: { ...buttonStyle, ...eventStyles.buttonStyle }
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
            
            <div style={combinedStyles.messagesContainerStyle}>
              {posts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px', color: '#666' }}>
                  No messages yet. Be the first to post!
                </div>
              ) : (
                posts.map(post => (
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
            
            {!guestName ? (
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
            ) : (
              <form onSubmit={handleSendMessage} style={combinedStyles.formStyle}>
                <div style={{ position: 'relative' }}>
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    style={{ 
                      ...combinedStyles.inputStyle,
                      minHeight: '80px',
                      resize: 'vertical'
                    }}
                    placeholder="Write a message..."
                    required
                  />
                  
                  <button 
                    type="submit" 
                    disabled={isSending || !newMessage.trim()}
                    style={{
                      ...combinedStyles.buttonStyle,
                      marginTop: '10px',
                      opacity: isSending || !newMessage.trim() ? 0.7 : 1
                    }}
                  >
                    {isSending ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                  <div>Posting as: <strong>{guestName}</strong></div>
                  <button 
                    type="button" 
                    onClick={() => setGuestName('')}
                    style={{ 
                      padding: '5px 10px', 
                      backgroundColor: '#f5f5f5', 
                      color: '#666',
                      border: '1px solid #ddd',
                      borderRadius: '4px', 
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    Change Name
                  </button>
                </div>
                
                {moderationError && (
                  <div style={{ color: 'red', marginTop: '10px' }}>
                    {moderationError}
                  </div>
                )}
              </form>
            )}
          </>
        ) : null}
      </div>
    </>
  );
};

export default LiveFeedPage; 