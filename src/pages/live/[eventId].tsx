import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { db } from '@/lib/firebaseConfig';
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
          liveFeedUrl: eventData.liveFeedUrl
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
    
    // Save guest name for future use
    localStorage.setItem('guestName', guestName.trim());
    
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
      // Keep the guest name for convenience
      
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message');
    } finally {
      setIsSending(false);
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
    <div style={containerStyle}>
      <div style={headerStyle}>
        <h1>Live Feed</h1>
        <Link href="/" style={{ color: '#4CAF50', textDecoration: 'none' }}>
          Home
        </Link>
      </div>
      
      <div style={eventInfoStyle}>
        <h2 style={{ marginTop: 0 }}>{event.name}</h2>
        <p><strong>Date:</strong> {new Date(event.date).toLocaleDateString()}</p>
        <p><strong>Type:</strong> {event.type}</p>
        <p><strong>Location:</strong> {event.location}</p>
      </div>
      
      <div style={messagesContainerStyle}>
        {posts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
            No messages yet. Be the first to post!
          </div>
        ) : (
          posts.map((post) => (
            <div 
              key={post.id} 
              style={{
                ...messageStyle,
                backgroundColor: '#e9f5ff',
                alignSelf: 'flex-start'
              }}
            >
              <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
                {post.guestName}
                <span style={{ fontWeight: 'normal', fontSize: '12px', color: '#666', marginLeft: '10px' }}>
                  {formatPostTime(post.createdAt)}
                </span>
              </div>
              <div>{post.content}</div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <form onSubmit={handleSendMessage} style={formStyle}>
        <input
          type="text"
          placeholder="Your Name"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          style={inputStyle}
          required
        />
        <textarea
          placeholder="Type your message here..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }}
          required
        />
        
        {moderationError && (
          <div style={errorStyle}>
            {moderationError}
          </div>
        )}
        
        <button 
          type="submit" 
          style={buttonStyle}
          disabled={isSending}
        >
          {isSending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
};

export default LiveFeedPage; 