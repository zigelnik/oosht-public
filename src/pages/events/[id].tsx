import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import AppLayout from '@/components/layouts/AppLayout';
import { db } from '@/lib/firebaseConfig';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

interface EventData {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any;
  liveFeedUrl?: string;
}

const EventPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const { user, loading } = useAuth();
  const [event, setEvent] = useState<EventData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    type: '',
    location: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);

  // Event types for the dropdown
  const eventTypes = [
    'Wedding',
    'Birthday',
    'Conference',
    'Corporate',
    'Party',
    'Other'
  ];

  // Generate liveFeedUrl using a function to ensure it's available server-side
  const getLiveFeedUrl = () => {
    if (typeof window !== 'undefined' && id) {
      return `${window.location.origin}/live/${id}`;
    }
    return '';
  };

  // Fetch event data when component mounts or ID changes
  useEffect(() => {
    if (id && user && !loading) {
      fetchEventData();
    }
  }, [id, user, loading]);

  const fetchEventData = async () => {
    if (!id) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      const eventDoc = await getDoc(eventDocRef);
      
      if (!eventDoc.exists()) {
        setError('Event not found');
        setIsLoading(false);
        return;
      }
      
      const eventData = eventDoc.data();
      
      // Check if the event belongs to the current user
      if (eventData.userId !== user?.uid) {
        setError('You do not have permission to view this event');
        setIsLoading(false);
        return;
      }
      
      const fullEventData: EventData = {
        id: eventDoc.id,
        name: eventData.name,
        date: eventData.date,
        type: eventData.type,
        location: eventData.location,
        userId: eventData.userId,
        createdAt: eventData.createdAt,
        liveFeedUrl: eventData.liveFeedUrl || getLiveFeedUrl()
      };
      
      setEvent(fullEventData);
      setFormData({
        name: fullEventData.name,
        date: fullEventData.date,
        type: fullEventData.type,
        location: fullEventData.location
      });
      
      // If liveFeedUrl doesn't exist in the document, save it
      if (!eventData.liveFeedUrl) {
        updateQrUrl(fullEventData.liveFeedUrl as string);
      }
      
    } catch (err: any) {
      console.error('Error fetching event:', err);
      setError('Failed to load event details');
    } finally {
      setIsLoading(false);
    }
  };

  // Function to update QR URL in the database
  const updateQrUrl = async (url: string) => {
    if (!id || !user) return;
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      await updateDoc(eventDocRef, {
        liveFeedUrl: url
      });
    } catch (err: any) {
      console.error('Error updating QR URL:', err);
      // Non-critical error, don't show to user
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !user) return;
    
    // Validate form data
    if (!formData.name || !formData.date || !formData.type || !formData.location) {
      setError('Please fill out all fields');
      return;
    }
    
    setIsSaving(true);
    setError(null);
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      
      await updateDoc(eventDocRef, {
        name: formData.name,
        date: formData.date,
        type: formData.type,
        location: formData.location,
        liveFeedUrl: event?.liveFeedUrl || getLiveFeedUrl(),
        // Don't update userId or createdAt
      });
      
      // Update local state
      if (event) {
        setEvent({
          ...event,
          name: formData.name,
          date: formData.date,
          type: formData.type,
          location: formData.location
        });
      }
      
      setIsEditing(false);
      
    } catch (err: any) {
      console.error('Error updating event:', err);
      setError('Failed to update event');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !user || !window.confirm('Are you sure you want to delete this event?')) return;
    
    setIsDeleting(true);
    
    try {
      // Delete the event document
      await deleteDoc(doc(db, 'events', id as string));
      
      // Navigate back to events page
      router.push('/events');
      
    } catch (err: any) {
      console.error('Error deleting event:', err);
      setError('Failed to delete event');
      setIsDeleting(false);
    }
  };

  // Auth check
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div>Loading...</div>;
  }

  // Styles
  const containerStyle: React.CSSProperties = {
    padding: '20px',
    maxWidth: '800px',
    margin: '0 auto'
  };

  const cardStyle: React.CSSProperties = {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '25px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    backgroundColor: 'white',
    marginTop: '20px'
  };

  const formGroupStyle: React.CSSProperties = {
    marginBottom: '15px'
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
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
    fontSize: '16px',
    marginRight: '10px'
  };

  const deleteButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#f44336'
  };

  const cancelButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#9e9e9e'
  };

  const linkStyle: React.CSSProperties = {
    color: '#4CAF50', 
    textDecoration: 'none'
  };

  const liveButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#2196F3', // Blue color for the live button
  };

  const qrCodeContainerStyle: React.CSSProperties = {
    display: showQRCode ? 'flex' : 'none',
    flexDirection: 'column',
    alignItems: 'center',
    marginTop: '20px',
    padding: '20px',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    backgroundColor: '#f9f9f9',
  };

  // Update the liveFeedUrl reference in the JSX
  const liveFeedUrl = event?.liveFeedUrl || getLiveFeedUrl();

  return (
    <AppLayout>
      <div style={containerStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1>Event Settings</h1>
          <Link href="/events" style={linkStyle}>
            ← Back to Events
          </Link>
        </div>
        
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '50px' }}>
            Loading event details...
          </div>
        ) : error ? (
          <div style={{ color: 'red', textAlign: 'center', padding: '50px' }}>
            {error}
          </div>
        ) : event ? (
          <div style={cardStyle}>
            {isEditing ? (
              <form onSubmit={handleSubmit}>
                <div style={formGroupStyle}>
                  <label htmlFor="name">Event Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    style={inputStyle}
                    required
                  />
                </div>
                
                <div style={formGroupStyle}>
                  <label htmlFor="date">Event Date</label>
                  <input
                    type="date"
                    id="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    style={inputStyle}
                    required
                  />
                </div>
                
                <div style={formGroupStyle}>
                  <label htmlFor="type">Event Type</label>
                  <select
                    id="type"
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    style={inputStyle}
                    required
                  >
                    {eventTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                
                <div style={formGroupStyle}>
                  <label htmlFor="location">Event Location</label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    style={inputStyle}
                    required
                  />
                </div>
                
                <div style={{ marginTop: '20px' }}>
                  <button 
                    type="submit" 
                    style={buttonStyle}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button 
                    type="button" 
                    style={cancelButtonStyle}
                    onClick={() => setIsEditing(false)}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div style={{ marginBottom: '30px' }}>
                  <h2 style={{ marginTop: 0 }}>{event.name}</h2>
                  
                  <div style={{ marginBottom: '15px' }}>
                    <strong>Date:</strong> {new Date(event.date).toLocaleDateString()}
                  </div>
                  
                  <div style={{ marginBottom: '15px' }}>
                    <strong>Type:</strong> {event.type}
                  </div>
                  
                  <div style={{ marginBottom: '15px' }}>
                    <strong>Location:</strong> {event.location}
                  </div>
                  
                  <div style={{ marginBottom: '15px', color: '#666' }}>
                    <strong>Created:</strong> {event.createdAt && new Date(event.createdAt.toDate()).toLocaleString()}
                  </div>
                </div>
                
                <div>
                  <button 
                    onClick={() => setIsEditing(true)} 
                    style={buttonStyle}
                  >
                    Edit Event
                  </button>
                  <button 
                    onClick={handleDelete} 
                    style={deleteButtonStyle}
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete Event'}
                  </button>
                  <Link href={`/live/${id}`} passHref>
                    <button style={liveButtonStyle}>
                      Go to Live Feed
                    </button>
                  </Link>
                  <button 
                    onClick={() => setShowQRCode(!showQRCode)} 
                    style={{...buttonStyle, backgroundColor: '#9C27B0'}}
                  >
                    {showQRCode ? 'Hide QR Code' : 'Show QR Code'}
                  </button>
                </div>

                <div style={qrCodeContainerStyle}>
                  <h3>Event QR Code</h3>
                  <p>Scan this code to access the live feed</p>
                  <div style={{ margin: '20px 0' }}>
                    <QRCodeSVG
                      value={liveFeedUrl}
                      size={200}
                      bgColor={"#ffffff"}
                      fgColor={"#000000"}
                      level={"L"}
                      includeMargin={false}
                    />
                  </div>
                  <p style={{ fontSize: '14px', marginBottom: '10px' }}>Or share this link:</p>
                  <input
                    type="text"
                    value={liveFeedUrl}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      fontSize: '14px',
                      backgroundColor: '#f5f5f5'
                    }}
                    onClick={(e) => e.currentTarget.select()}
                  />
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
};

export default EventPage; 